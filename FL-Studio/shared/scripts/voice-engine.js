/*
 * Klangerzeuger mit einstellbarem Klang (Patch): Oszillatoren → Filter → Hüllkurve → Ausgang.
 * Reglerbewegungen gelten sofort, auch für Töne, die schon klingen.
 */
(() => {
  'use strict';

  const { patchRules: rules } = window.Studio;
  const { settling } = rules;

  const OUTPUT_LEVEL = 0.3;
  const SMOOTH = 0.02;
  const FADE_OUT = 0.03;
  const FILTER_CENTS = 1200;
  const OSCILLATOR_TYPES = { saw: 'sawtooth' };

  /** @param {AudioNode} [destination] Ziel im Mischpult. Ohne Angabe spielt der Klangerzeuger allein, über einen eigenen Limiter. */
  function createVoiceEngine(context, startPatch, destination = createLimiter(context)) {
    const noise = createNoise(context);
    const output = context.createGain();
    output.connect(destination);

    let patch = startPatch;
    let voices = [];
    let monoVoice = null;
    let monoNotes = []; // gehaltene Töne im Mono-Betrieb, der letzte klingt
    output.gain.value = OUTPUT_LEVEL * patch.level;

    /* ---------- Stimmen ---------- */

    function gainNode(value) {
      const node = context.createGain();
      node.gain.value = value;
      return node;
    }

    const qualityOf = ({ filterType, resonance }) => (filterType === 'bandpass' ? 10 ** (resonance / 20) : resonance);

    function createSource({ wave, coarse, fine }, note, time) {
      if (wave === 'noise') {
        const source = context.createBufferSource();
        source.buffer = noise;
        source.loop = true;
        source.start(time);
        return source;
      }
      const source = context.createOscillator();
      source.type = OSCILLATOR_TYPES[wave] ?? wave;
      source.frequency.value = rules.frequencyOf(note + coarse);
      source.detune.setValueAtTime(fine + patch.pitchAmount * 100, time);
      if (patch.pitchAmount) source.detune.setTargetAtTime(fine, time, settling(patch.pitchDecay));
      source.start(time);
      return source;
    }

    function createVoice(note, time) {
      const filter = context.createBiquadFilter();
      const envelope = gainNode(0);
      const tremolo = gainNode(1);
      filter.connect(envelope).connect(tremolo).connect(output);

      const shares = rules.sharesOf(patch);
      const oscillators = patch.oscillators.map((settings, index) => {
        const source = createSource(settings, note, time);
        const share = gainNode(shares[index]);
        source.connect(share).connect(filter);
        return { source, share, wave: settings.wave };
      });

      const lfo = context.createOscillator();
      const lfoDepths = { cutoff: gainNode(0), pitch: gainNode(0), volume: gainNode(0) };
      Object.values(lfoDepths).forEach((depth) => lfo.connect(depth));
      lfoDepths.cutoff.connect(filter.detune);
      lfoDepths.volume.connect(tremolo.gain);
      oscillators.filter(({ source }) => source.detune).forEach(({ source }) => lfoDepths.pitch.connect(source.detune));
      lfo.start(time);

      const voice = { note, pitches: [{ note, time }], on: time, off: Infinity, patch, filter, envelope, tremolo, oscillators, lfo, lfoDepths };
      applyPatch(voice, time, 0);
      shapeStart(voice, time);
      voices.push(voice);
      return voice;
    }

    function shapeStart({ filter, envelope }, time) {
      const rise = Math.max(rules.MIN_ATTACK, patch.attack);
      envelope.gain.setValueAtTime(0, time);
      envelope.gain.linearRampToValueAtTime(1, time + rise);
      envelope.gain.setTargetAtTime(patch.sustain, time + rise, settling(patch.decay));
      if (!patch.filterAmount) return;
      const filterRise = Math.max(rules.MIN_ATTACK, patch.filterAttack);
      filter.detune.setValueAtTime(0, time);
      filter.detune.linearRampToValueAtTime(patch.filterAmount * FILTER_CENTS, time + filterRise);
      filter.detune.setTargetAtTime(0, time + filterRise, settling(patch.filterDecay));
    }

    /** Überträgt alles, was sich an einer klingenden Stimme noch ändern lässt. Hüllkurven gelten ab dem nächsten Ton. */
    function applyPatch(voice, time, smooth = SMOOTH) {
      const set = (parameter, value) => (smooth
        ? parameter.setTargetAtTime(value, time, smooth) : parameter.setValueAtTime(value, time));
      const { filter, oscillators, lfo, lfoDepths, tremolo } = voice;
      const depth = patch.lfoDepth / 100;
      const depthFor = (target) => (patch.lfoTarget === target ? depth : 0);
      filter.type = patch.filterType;
      set(filter.frequency, patch.cutoff);
      set(filter.Q, qualityOf(patch));
      lfo.type = patch.lfoWave;
      set(lfo.frequency, patch.lfoRate);
      set(lfoDepths.cutoff.gain, depthFor('cutoff') * rules.LFO_REACH.cutoff * FILTER_CENTS);
      set(lfoDepths.pitch.gain, depthFor('pitch') * rules.LFO_REACH.pitch * 100);
      set(lfoDepths.volume.gain, depthFor('volume') / 2);
      set(tremolo.gain, 1 - depthFor('volume') / 2);
      const shares = rules.sharesOf(patch);
      oscillators.forEach(({ source, share, wave }, index) => {
        const { wave: nextWave, coarse, fine } = patch.oscillators[index];
        set(share.gain, shares[index]);
        if (!source.frequency || nextWave === 'noise') return; // Rauschen lässt sich erst beim nächsten Ton tauschen.
        if (nextWave !== wave) source.type = OSCILLATOR_TYPES[nextWave] ?? nextWave;
        if (!smooth) return;
        set(source.frequency, rules.frequencyOf(voice.note + coarse));
        set(source.detune, fine);
      });
      voice.patch = patch;
    }

    function releaseVoice(voice, time) {
      if (voice.off !== Infinity) return;
      voice.off = time;
      const { gain } = voice.envelope;
      gain.cancelScheduledValues(time);
      const level = rules.heldLevel(voice.patch, time - voice.on);
      // Wer im Anstieg loslässt, streicht die Rampe. Sie muss bis zum Loslassen neu gezogen werden.
      if (time - voice.on < voice.patch.attack) gain.linearRampToValueAtTime(level, time);
      else gain.setValueAtTime(level, time);
      gain.setTargetAtTime(0, time, settling(patch.release));
      endVoice(voice, time + patch.release * 2 + 0.1);
    }

    function endVoice(voice, time) {
      voice.end = time;
      [...voice.oscillators.map(({ source }) => source), voice.lfo].forEach((source) => source.stop(time));
    }

    function glideTo(voice, note, time) {
      voice.oscillators.forEach(({ source }, index) => {
        source.frequency?.setTargetAtTime(rules.frequencyOf(note + patch.oscillators[index].coarse), time, settling(patch.glide));
      });
      voice.note = note;
      voice.pitches.push({ note, time });
    }

    /* ---------- Spielen ---------- */

    function noteOn(note, time = context.currentTime) {
      dropEnded();
      if (!patch.isMono) {
        createVoice(note, time);
        return;
      }
      monoNotes.push(note);
      if (monoVoice && monoVoice.off === Infinity) glideTo(monoVoice, note, time);
      else monoVoice = createVoice(note, time);
    }

    function noteOff(note, time = context.currentTime) {
      const isMonoNote = monoNotes.includes(note);
      monoNotes = monoNotes.filter((held) => held !== note);
      if (isMonoNote && monoVoice) {
        if (!monoNotes.length) releaseVoice(monoVoice, time);
        else if (monoVoice.note === note) glideTo(monoVoice, monoNotes.at(-1), time);
        return;
      }
      voices.filter((voice) => voice.note === note && voice !== monoVoice).forEach((voice) => releaseVoice(voice, time));
    }

    /** Beendet alles, auch schon geplante Töne, ohne Knacksen. */
    function stopAll() {
      const now = context.currentTime;
      voices.forEach((voice) => {
        const { gain } = voice.envelope;
        const heldFor = voice.off - voice.on;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(rules.levelAt(voice.patch, now - voice.on, heldFor), now);
        gain.setTargetAtTime(0, now, FADE_OUT / 3);
        voice.off = Math.min(voice.off, now);
        endVoice(voice, now + FADE_OUT * 2);
      });
      voices = voices.filter(({ on }) => on <= now);
      monoVoice = null;
      monoNotes = [];
    }

    function setPatch(next) {
      const now = context.currentTime;
      if (patch.isMono !== next.isMono) stopAll();
      patch = next;
      output.gain.setTargetAtTime(OUTPUT_LEVEL * patch.level, now, SMOOTH);
      voices.filter(({ off }) => off === Infinity || off > now).forEach((voice) => applyPatch(voice, Math.max(now, voice.on)));
    }

    function dropEnded() {
      voices = voices.filter(({ end = Infinity }) => end > context.currentTime - 2);
    }

    return {
      noteOn, noteOff, setPatch, stopAll,
      /** Anschläge der letzten Sekunden als { pitches, on, off, patch }, für das Klangband. */
      articulations: () => voices,
      isSounding: () => voices.some(({ end = Infinity }) => end > context.currentTime),
    };
  }

  function createLimiter(context) {
    const limiter = context.createDynamicsCompressor();
    Object.entries({ threshold: -8, knee: 6, ratio: 14, attack: 0.003, release: 0.15 })
      .forEach(([name, value]) => { limiter[name].value = value; });
    limiter.connect(context.destination);
    return limiter;
  }

  function createNoise(context) {
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  window.Studio.createVoiceEngine = createVoiceEngine;
})();
