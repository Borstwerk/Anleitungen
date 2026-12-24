/*
 * Klang der Effekte. Jedes Deck hat eine eigene Kette hinter Regler und Crossfader:
 *
 *   Deck → Bitcrusher → Gate → Flanger → Phaser ─┬──────────→ Summe
 *                                                ├→ Echo ───→
 *                                                └→ Hall ───→
 *
 * Echo und Hall liegen hinter dem Regler. So klingen sie weiter, wenn der Song schon weg ist.
 */
(() => {
  'use strict';

  const GLIDE = 0.015;
  const GATE = { open: 0.5, edge: 0.004 };
  const REVERB_SECONDS = 3;
  const SWEEP_BEATS = 8; // eine Wellenbewegung dauert achtmal die eingestellte Länge

  function node(context, type, settings, destination) {
    const created = context[`create${type}`]();
    Object.entries(settings).forEach(([name, value]) => {
      if (created[name] instanceof AudioParam) created[name].value = value;
      else created[name] = value;
    });
    if (destination) created.connect(destination);
    return created;
  }

  /** Weg am Effekt vorbei und Weg hindurch. `keepsDry` lässt den trockenen Klang immer stehen. */
  function createInsert(context, { keepsDry = false } = {}) {
    const input = context.createGain();
    const output = context.createGain();
    const dry = node(context, 'Gain', { gain: 1 }, output);
    const wet = node(context, 'Gain', { gain: 0 }, output);
    input.connect(dry);
    return {
      input, output, wet,
      mix(amount) {
        wet.gain.setTargetAtTime(amount, context.currentTime, GLIDE);
        if (!keepsDry) dry.gain.setTargetAtTime(1 - amount, context.currentTime, GLIDE);
        // Beide Wege zusammen sind lauter als einer, das gleicht der Ausgang aus.
        else output.gain.setTargetAtTime(1 / (1 + 0.5 * amount), context.currentTime, GLIDE);
      },
    };
  }

  function createCrusher(context) {
    const insert = createInsert(context);
    const smooth = node(context, 'BiquadFilter', { type: 'lowpass', frequency: 9000 }, insert.wet);
    const shaper = node(context, 'WaveShaper', {}, smooth);
    insert.input.connect(shaper);
    let bits = null;

    /** Rundet den Klang auf wenige Stufen. */
    function setBits(next) {
      if (next === bits) return;
      bits = next;
      const levels = 2 ** (bits - 1);
      shaper.curve = Float32Array.from({ length: 8192 }, (_, index) => Math.round(((index / 8191) * 2 - 1) * levels) / levels);
    }

    return { ...insert, set({ isOn, amount }) { setBits(Math.round(6 - amount * 4)); insert.mix(isOn ? 1 : 0); } };
  }

  /** Zerhackt den Klang. Das Muster läuft wie die Platte, deshalb bleibt es immer im Takt. */
  function createGate(context, beatLength) {
    const gain = context.createGain();
    const depth = node(context, 'Gain', { gain: 0 }, gain.gain);
    let pattern = null;
    let beats = null;
    let motion = null;

    function createPattern() {
      const samples = new Float32Array(Math.round(beats * beatLength * context.sampleRate));
      const edge = GATE.edge * context.sampleRate;
      const open = samples.length * GATE.open;
      for (let i = 0; i < samples.length; i++) samples[i] = Math.min(1, i / edge, Math.max(0, (open - i) / edge));
      return Studio.toAudioBuffer(context, [samples], context.sampleRate);
    }

    function restart() {
      pattern?.stop();
      if (!motion || !beats) return;
      pattern = node(context, 'BufferSource', { buffer: createPattern(), loop: true, playbackRate: Math.abs(motion.rate) }, depth);
      const elapsed = (context.currentTime - motion.time) * motion.rate;
      const phase = motion.beat * beatLength + elapsed;
      const size = beats * beatLength;
      pattern.start(context.currentTime, ((phase % size) + size) % size);
    }

    return {
      input: gain, output: gain,
      set({ isOn, amount, beats: next }) {
        const share = isOn ? 0.4 + 0.6 * amount : 0;
        gain.gain.setTargetAtTime(1 - share, context.currentTime, GLIDE);
        depth.gain.setTargetAtTime(share, context.currentTime, GLIDE);
        if (next !== beats) { beats = next; restart(); }
      },
      follow(next) { motion = next; restart(); },
    };
  }

  /** Verzögerung um wenige Millisekunden, die langsam wandert: das Düsenjet-Geräusch. */
  function createFlanger(context) {
    const insert = createInsert(context, { keepsDry: true });
    const delay = node(context, 'Delay', { delayTime: 0.0032 }, insert.wet);
    const feedback = node(context, 'Gain', { gain: 0.6 }, delay);
    delay.connect(feedback);
    insert.input.connect(delay);
    const width = node(context, 'Gain', { gain: 0.0027 }, delay.delayTime);
    const wave = node(context, 'Oscillator', { type: 'sine' }, width);
    wave.start();
    return {
      ...insert,
      set({ isOn, amount, beats, beatTime }) {
        wave.frequency.setTargetAtTime(1 / (beats * SWEEP_BEATS * beatTime), context.currentTime, 0.1);
        feedback.gain.setTargetAtTime(0.35 + 0.4 * amount, context.currentTime, GLIDE);
        insert.mix(isOn ? 0.35 + 0.5 * amount : 0);
      },
    };
  }

  /** Sechs Allpässe verdrehen die Schwingung. Zusammen mit dem Original löschen sich wandernde Stellen aus. */
  function createPhaser(context) {
    const insert = createInsert(context, { keepsDry: true });
    const stages = Array.from({ length: 6 }, () => node(context, 'BiquadFilter', { type: 'allpass', frequency: 900, Q: 0.6 }));
    insert.input.connect(stages[0]);
    stages.forEach((stage, index) => stage.connect(stages[index + 1] ?? insert.wet));
    const width = node(context, 'Gain', { gain: 1900 });
    stages.forEach((stage) => width.connect(stage.detune));
    const wave = node(context, 'Oscillator', { type: 'triangle' }, width);
    wave.start();
    return {
      ...insert,
      set({ isOn, amount, beats, beatTime }) {
        wave.frequency.setTargetAtTime(1 / (beats * SWEEP_BEATS * beatTime), context.currentTime, 0.1);
        insert.mix(isOn ? 0.4 + 0.6 * amount : 0);
      },
    };
  }

  function createEcho(context, output) {
    const input = node(context, 'Gain', { gain: 0 });
    const delay = context.createDelay(3);
    const thin = node(context, 'BiquadFilter', { type: 'highpass', frequency: 260 });
    const dark = node(context, 'BiquadFilter', { type: 'lowpass', frequency: 4200 });
    const feedback = node(context, 'Gain', { gain: 0.5 }, delay);
    input.connect(delay).connect(thin).connect(dark).connect(feedback);
    dark.connect(output);
    return {
      input,
      set({ isOn, amount, beats, beatTime }) {
        delay.delayTime.setTargetAtTime(beats * beatTime, context.currentTime, 0.03);
        feedback.gain.setTargetAtTime(0.3 + 0.45 * amount, context.currentTime, GLIDE);
        input.gain.setTargetAtTime(isOn ? 0.35 + 0.55 * amount : 0, context.currentTime, GLIDE);
      },
    };
  }

  function createReverb(context, output) {
    const input = node(context, 'Gain', { gain: 0 });
    const length = REVERB_SECONDS * context.sampleRate;
    const room = context.createBuffer(2, length, context.sampleRate);
    for (let side = 0; side < 2; side++) {
      const samples = room.getChannelData(side);
      for (let i = 0; i < length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2.6;
    }
    const thin = node(context, 'BiquadFilter', { type: 'highpass', frequency: 220 });
    input.connect(thin).connect(node(context, 'Convolver', { buffer: room }, output));
    return {
      input,
      set({ isOn, amount }) { input.gain.setTargetAtTime(isOn ? 0.6 + 1.4 * amount : 0, context.currentTime, GLIDE); },
    };
  }

  /**
   * Effektkette eines Decks.
   * @param {number} beatLength Länge eines Schlags in der Aufnahme, in Sekunden
   */
  function createEffectChain(context, destination, beatLength) {
    const units = {
      crusher: createCrusher(context), gate: createGate(context, beatLength), flanger: createFlanger(context), phaser: createPhaser(context),
      echo: createEcho(context, destination), reverb: createReverb(context, destination),
    };
    units.crusher.output.connect(units.gate.input);
    units.gate.output.connect(units.flanger.input);
    units.flanger.output.connect(units.phaser.input);
    [destination, units.echo.input, units.reverb.input].forEach((target) => units.phaser.output.connect(target));
    return {
      input: units.crusher.input,
      /** @param {{ active: Set<string>, amount: number, beats: number, beatTime: number }} settings `beatTime` ist ein Schlag im laufenden Tempo */
      set({ active, ...settings }) {
        Object.entries(units).forEach(([name, unit]) => unit.set({ ...settings, isOn: active.has(name) }));
      },
      follow: units.gate.follow,
    };
  }

  const { Studio } = window;
  Studio.createEffectChain = createEffectChain;
})();
