/*
 * Klangerzeugung mit der Web Audio API, ohne eine einzige Audiodatei.
 * createSynth() nimmt jeden BaseAudioContext, also auch einen OfflineAudioContext zum Messen.
 *
 * Signalweg: Stimme → Kanal (Pegel, Panorama) → Bus (Drums oder Musik) → Klangfarbe → Limiter → Ausgang
 *                                            └→ Hall und Echo, sobald der Mix aktiv ist
 */
(() => {
  'use strict';

  const SILENCE = 0.0001;
  const frequencyOf = (note) => 440 * 2 ** ((note - 69) / 12);

  /** Pegel, Panorama und Effektanteile pro Klang. Gemessen und abgeglichen, siehe README. */
  const CHANNELS = {
    kick: { bus: 'drums', gain: 1 },
    rim: { bus: 'drums', gain: 0.7, pan: -0.3, reverb: 0.25 },
    clap: { bus: 'drums', gain: 1.2, reverb: 0.3 },
    snare: { bus: 'drums', gain: 0.65, reverb: 0.3 },
    hat: { bus: 'drums', gain: 0.55, pan: 0.22 },
    openHat: { bus: 'drums', gain: 0.36, pan: -0.18 },
    crash: { bus: 'drums', gain: 0.3, pan: 0.3, reverb: 0.3 },
    congaHigh: { bus: 'drums', gain: 0.38, pan: 0.45, reverb: 0.22 },
    congaLow: { bus: 'drums', gain: 0.44, pan: 0.3, reverb: 0.22 },
    shaker: { bus: 'drums', gain: 0.22, pan: -0.5 },
    piano: { bus: 'music', gain: 0.15, reverb: 0.3, delay: 0.08 },
    bass: { bus: 'music', gain: 0.28 },
    choir: { bus: 'music', gain: 0.29, reverb: 0.7 },
    chop: { bus: 'music', gain: 0.42, pan: 0.2, reverb: 0.35, delay: 0.45 },
    pluck: { bus: 'music', gain: 0.26, wander: 0.7, reverb: 0.3, delay: 0.3 },
    brass: { bus: 'music', gain: 0.36, pan: -0.35, reverb: 0.25 },
    crackle: { bus: 'music', gain: 0.1 },
    lead: { bus: 'music', gain: 0.24, reverb: 0.3, delay: 0.3 },
    strings: { bus: 'music', gain: 0.068, pan: 0.25, reverb: 0.6 },
    riser: { bus: 'music', gain: 0.1, reverb: 0.5 },
    downlifter: { bus: 'music', gain: 0.16, reverb: 0.5 },
    bell: { bus: 'music', gain: 0.3, reverb: 0.6, delay: 0.3 },
    beep: { bus: 'music', gain: 0.12 },
  };

  const OUTPUT_LEVEL = 0.88; // Reserve, damit auch der volle Mix nicht übersteuert.
  const ECHO_TIME = 0.375; // Punktierte Achtel bei 120 BPM, bis setTempo() es genau weiß.
  const DUCK_DEPTH = 0.4;
  const DUCK_RECOVERY = 0.26;
  const CURTAIN = { open: 20000, start: 9000, closed: 320 }; // Hertz

  /** @param {AudioNode} destination wohin der fertige Klang geht, etwa in einen Kanal statt direkt zum Lautsprecher */
  function createSynth(context, destination = context.destination) {
    const noise = createNoiseBuffer(context, 2);
    const crackle = createCrackleBuffer(context, 4);
    const mixer = createMixer(context, destination);
    const sources = new Set();

    /* ---------- Bausteine ---------- */

    function gainNode(value, destination) {
      const node = context.createGain();
      node.gain.value = value;
      node.connect(destination);
      return node;
    }

    function filterNode(type, frequency, q, destination) {
      const node = context.createBiquadFilter();
      node.type = type;
      node.frequency.value = frequency;
      node.Q.value = q;
      node.connect(destination);
      return node;
    }

    /** Hüllkurve für Schläge: schnell da, klingt von selbst aus. */
    function strike(destination, time, peak, decay, attack = 0.002) {
      const node = gainNode(0, destination);
      node.gain.setValueAtTime(0, time);
      node.gain.linearRampToValueAtTime(peak, time + attack);
      node.gain.exponentialRampToValueAtTime(SILENCE, time + attack + decay);
      return node;
    }

    /** Hüllkurve für angeschlagene Saiten: sinkt, solange die Taste gehalten wird. */
    function fade(destination, time, peak, duration, release) {
      const node = gainNode(0, destination);
      node.gain.setValueAtTime(0, time);
      node.gain.linearRampToValueAtTime(peak, time + 0.004);
      node.gain.exponentialRampToValueAtTime(0.35 * peak, time + duration);
      node.gain.linearRampToValueAtTime(0, time + duration + release);
      return node;
    }

    /** Hüllkurve für gehaltene Töne: steigt, hält, fällt nach dem Loslassen. */
    function hold(destination, time, peak, attack, duration, release) {
      const node = gainNode(0, destination);
      const sustainEnd = time + Math.max(attack, duration);
      node.gain.setValueAtTime(0, time);
      node.gain.linearRampToValueAtTime(peak, time + attack);
      node.gain.setValueAtTime(peak, sustainEnd);
      node.gain.linearRampToValueAtTime(0, sustainEnd + release);
      return node;
    }

    /** Merkt sich klingende Quellen, damit release() sie alle beenden kann. */
    function track(node, endTime) {
      sources.add(node);
      node.onended = () => sources.delete(node);
      node.stop(endTime);
      return node;
    }

    function oscillator(type, frequency, time, duration, destination, detune = 0) {
      const node = context.createOscillator();
      node.type = type;
      node.frequency.value = frequency;
      node.detune.value = detune;
      node.connect(destination);
      node.start(time);
      return track(node, time + duration);
    }

    function sample(buffer, time, duration, destination) {
      const node = context.createBufferSource();
      node.buffer = buffer;
      node.loop = true;
      node.connect(destination);
      node.start(time, Math.random() * (buffer.duration - 0.1));
      return track(node, time + duration);
    }

    function noiseHit(destination, time, filterType, frequency, peak, decay, q = 0.8) {
      const envelope = strike(destination, time, peak, decay);
      sample(noise, time, decay + 0.05, filterNode(filterType, frequency, q, envelope));
    }

    /** Rauschen, dessen Tonlage wandert. */
    function noiseSweep(destination, time, duration, from, to) {
      const filter = filterNode('bandpass', from, 1.6, destination);
      filter.frequency.setValueAtTime(from, time);
      filter.frequency.exponentialRampToValueAtTime(to, time + duration);
      sample(noise, time, duration, filter);
    }

    function drumTone(destination, time, from, to, sweep, peak, decay, type = 'sine') {
      const node = oscillator(type, from, time, decay + 0.05, strike(destination, time, peak, decay));
      node.frequency.setValueAtTime(from, time);
      node.frequency.exponentialRampToValueAtTime(to, time + sweep);
    }

    /** Stimme aus Sägezahn und drei Formantfiltern, also den Resonanzen eines Mundraums. */
    function formants(destination, [first, second, third]) {
      const input = context.createGain();
      input.connect(filterNode('bandpass', first, 7, gainNode(1, destination)));
      input.connect(filterNode('bandpass', second, 9, gainNode(0.6, destination)));
      input.connect(filterNode('bandpass', third, 10, gainNode(0.25, destination)));
      return input;
    }

    /* ---------- Klänge: (Ziel, { time, duration, notes, velocity }) ---------- */

    const voices = {
      kick(out, { time, velocity }) {
        drumTone(out, time, 165, 47, 0.09, velocity, 0.36);
        noiseHit(out, time, 'highpass', 3000, 0.18 * velocity, 0.012);
      },
      rim(out, { time, velocity }) {
        drumTone(out, time, 1750, 1650, 0.02, 0.6 * velocity, 0.035, 'triangle');
        noiseHit(out, time, 'bandpass', 2600, velocity, 0.03, 2);
      },
      clap(out, { time, velocity }) {
        for (const offset of [0, 0.012, 0.024]) {
          noiseHit(out, time + offset, 'bandpass', 1500, 0.8 * velocity, 0.018, 1.4);
        }
        noiseHit(out, time + 0.034, 'bandpass', 1350, velocity, 0.17, 1.1);
      },
      snare(out, { time, velocity }) {
        drumTone(out, time, 250, 175, 0.05, 0.6 * velocity, 0.12, 'triangle');
        noiseHit(out, time, 'highpass', 1400, 0.8 * velocity, 0.15);
      },
      hat(out, { time, velocity }) {
        noiseHit(out, time, 'highpass', 8200, velocity, 0.03 + 0.035 * velocity);
      },
      /** `decay` bestimmt, wie lange sie ausklingt, `cutAfter`, wann eine andere Hi-Hat sie abschneidet. */
      openHat(out, { time, velocity, decay = 0.2, cutAfter = Infinity }) {
        const choke = gainNode(1, out);
        if (cutAfter < decay) {
          choke.gain.setValueAtTime(1, time + cutAfter);
          choke.gain.linearRampToValueAtTime(0, time + cutAfter + 0.012);
        }
        noiseHit(choke, time, 'highpass', 7200, velocity, decay);
      },
      crash(out, { time, velocity }) {
        noiseHit(out, time, 'highpass', 4800, velocity, 1.7);
        noiseHit(out, time, 'bandpass', 7600, 0.7 * velocity, 0.9, 3);
      },
      congaHigh(out, { time, velocity }) {
        drumTone(out, time, 390, 325, 0.04, velocity, 0.16);
      },
      congaLow(out, { time, velocity }) {
        drumTone(out, time, 245, 198, 0.05, velocity, 0.24);
      },
      shaker(out, { time, velocity }) {
        const envelope = strike(out, time, velocity, 0.05, 0.02);
        sample(noise, time, 0.1, filterNode('bandpass', 6400, 1.2, envelope));
      },

      piano(out, { time, duration, notes, velocity }) {
        for (const note of notes) {
          const frequency = frequencyOf(note);
          const envelope = fade(out, time, velocity, duration, 0.12);
          const carrier = oscillator('sine', frequency, time, duration + 0.15, envelope);
          // Frequenzmodulation gibt den glockigen Anschlag eines E-Pianos.
          const modulation = context.createGain();
          modulation.gain.setValueAtTime(frequency * 1.6 * velocity, time);
          modulation.gain.exponentialRampToValueAtTime(frequency * 0.12, time + 0.35);
          modulation.connect(carrier.frequency);
          oscillator('sine', frequency * 2, time, duration + 0.15, modulation);
        }
      },
      bass(out, { time, duration, notes, velocity }) {
        const frequency = frequencyOf(notes[0]);
        const envelope = hold(out, time, velocity, 0.006, duration, 0.05);
        const filter = filterNode('lowpass', 300, 5, envelope);
        filter.frequency.setValueAtTime(260 + 900 * velocity, time);
        filter.frequency.exponentialRampToValueAtTime(230, time + 0.2);
        oscillator('sawtooth', frequency, time, duration + 0.1, gainNode(0.5, filter));
        oscillator('sawtooth', frequency, time, duration + 0.1, gainNode(0.3, filter), 9);
        oscillator('sine', frequency, time, duration + 0.1, gainNode(0.6, envelope));
      },
      choir(out, { time, duration, notes, velocity }) {
        const mouth = formants(hold(out, time, velocity, 0.28, duration - 0.1, 0.45), [780, 1180, 2800]);
        for (const note of notes) {
          for (const detune of [-9, 0, 8]) {
            const voice = oscillator('sawtooth', frequencyOf(note), time, duration + 0.6, mouth, detune);
            const depth = gainNode(5, voice.detune);
            oscillator('sine', 4.8 + detune / 20, time, duration + 0.6, depth);
          }
        }
      },
      chop(out, { time, duration, notes, velocity }) {
        const mouth = formants(hold(out, time, 1.5 * velocity, 0.012, duration * 0.7, 0.06), [560, 1650, 2700]);
        const frequency = frequencyOf(notes[0]);
        const voice = oscillator('sawtooth', frequency, time, duration + 0.1, mouth);
        voice.frequency.setValueAtTime(frequency * 0.94, time);
        voice.frequency.exponentialRampToValueAtTime(frequency, time + 0.05);
      },
      pluck(out, { time, notes, velocity }) {
        const envelope = strike(out, time, velocity, 0.22);
        const filter = filterNode('lowpass', 1200, 3, envelope);
        filter.frequency.setValueAtTime(5200, time);
        filter.frequency.exponentialRampToValueAtTime(900, time + 0.14);
        oscillator('triangle', frequencyOf(notes[0]), time, 0.3, filter);
        oscillator('square', frequencyOf(notes[0]), time, 0.3, gainNode(0.3, filter), 6);
      },
      brass(out, { time, duration, notes, velocity }) {
        // Enger Frequenzbereich, damit es nach einem abgespielten Stück Schallplatte klingt.
        const envelope = hold(out, time, velocity, 0.018, duration * 0.8, 0.05);
        const record = filterNode('bandpass', 1300, 0.7, envelope);
        for (const note of notes) {
          const voice = oscillator('sawtooth', frequencyOf(note), time, duration + 0.1, gainNode(0.5, record));
          voice.detune.setValueAtTime(-45, time);
          voice.detune.linearRampToValueAtTime(0, time + 0.06);
        }
      },
      crackle(out, { time, duration, velocity }) {
        sample(crackle, time, duration, gainNode(velocity, out));
      },
      lead(out, { time, duration, notes, velocity }) {
        const envelope = hold(out, time, velocity, 0.02, duration, 0.14);
        const filter = filterNode('lowpass', 2600, 1.5, envelope);
        const frequency = frequencyOf(notes[0]);
        const oscillators = [
          oscillator('square', frequency, time, duration + 0.2, gainNode(0.35, filter)),
          oscillator('sawtooth', frequency, time, duration + 0.2, gainNode(0.35, filter), 7),
        ];
        const vibrato = context.createGain();
        vibrato.gain.setValueAtTime(0, time);
        vibrato.gain.linearRampToValueAtTime(14, time + Math.max(0.25, duration));
        oscillators.forEach((voice) => vibrato.connect(voice.detune));
        oscillator('sine', 5.4, time, duration + 0.2, vibrato);
      },
      strings(out, { time, duration, notes, velocity }) {
        const envelope = hold(out, time, velocity, 0.35, duration - 0.1, 0.4);
        const filter = filterNode('lowpass', 4200, 0.7, envelope);
        for (const detune of [-12, -4, 5, 13]) {
          oscillator('sawtooth', frequencyOf(notes[0]), time, duration + 0.5, filter, detune);
        }
      },
      riser(out, { time, duration, velocity }) {
        const envelope = gainNode(0, out);
        envelope.gain.setValueAtTime(SILENCE, time);
        envelope.gain.exponentialRampToValueAtTime(velocity, time + duration * 0.96);
        envelope.gain.linearRampToValueAtTime(0, time + duration);
        noiseSweep(envelope, time, duration, 500, 7000);
      },
      downlifter(out, { time, duration, velocity }) {
        const envelope = gainNode(0, out);
        envelope.gain.setValueAtTime(velocity, time);
        envelope.gain.exponentialRampToValueAtTime(SILENCE, time + duration);
        noiseSweep(envelope, time, duration, 6000, 260);
      },
      bell(out, { time, notes, velocity }) {
        [[1, 0.6], [2.76, 0.3], [5.4, 0.14]].forEach(([ratio, level]) => {
          const envelope = strike(out, time, level * velocity, 1.4 / ratio + 0.2);
          oscillator('sine', frequencyOf(notes[0]) * ratio, time, 1.8, envelope);
        });
      },
      /** Ein Sound, den noch niemand ausgesucht hat. */
      beep(out, { time, duration, notes, velocity }) {
        const envelope = hold(out, time, velocity, 0.004, duration * 0.8, 0.02);
        for (const note of notes) oscillator('square', frequencyOf(note), time, duration + 0.1, envelope);
      },
    };

    /** `trim` ist ein Pegel nur für diesen Ton. Anders als `velocity` ändert er die Klangfarbe nicht. */
    function play(voice, { time, duration = 0.2, notes = [], velocity = 0.8, trim = 1, ...options }) {
      if (!trim) return;
      const channel = mixer.channel(voice);
      voices[voice](trim === 1 ? channel : gainNode(trim, channel), { time, duration, notes, velocity, ...options });
      if (voice === 'kick') mixer.duck(time);
    }

    /** Bricht alles ab, was klingt oder schon geplant ist, ohne Knacksen. */
    function release() {
      const end = context.currentTime + 0.06;
      mixer.dip(end);
      sources.forEach((node) => node.stop(end));
    }

    return { play, release, setMastered: mixer.setMastered, setTempo: mixer.setTempo, sweep: mixer.sweep, analyser: mixer.analyser,
      sum: mixer.sum, setWetness: mixer.setWetness, createInput: mixer.createInput, setDucking: mixer.setDucking, muffle: mixer.muffle };
  }

  function createMixer(context, destination) {
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -7;
    limiter.knee.value = 4;
    limiter.ratio.value = 16;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.12;
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    const output = context.createGain();
    output.gain.value = OUTPUT_LEVEL;
    limiter.connect(output).connect(analyser).connect(destination);

    const tone = context.createBiquadFilter();
    tone.type = 'highshelf';
    tone.frequency.value = 3200;
    // Filter über dem ganzen Song. Offen lässt es alles durch.
    const curtain = context.createBiquadFilter();
    curtain.type = 'lowpass';
    curtain.frequency.value = CURTAIN.open;
    tone.connect(curtain).connect(limiter);

    const buses = { drums: context.createGain(), music: context.createGain() };
    buses.drums.connect(tone);
    buses.music.connect(tone);

    const wet = context.createGain();
    wet.connect(tone);
    const reverb = context.createConvolver();
    reverb.buffer = createReverbImpulse(context, 1.9);
    reverb.connect(wet);
    const delay = createEcho(context, wet);

    const channels = new Map();
    let mastered = false;
    let wetness = 1;
    let isDucking = true;
    let curtainRest = CURTAIN.open;

    function channel(name) {
      if (!channels.has(name)) channels.set(name, createChannel(CHANNELS[name]));
      return channels.get(name).input;
    }

    function createChannel({ bus, gain, pan = 0, wander = 0, reverb: toReverb = 0, delay: toDelay = 0 }) {
      const input = context.createGain();
      input.gain.value = gain;
      const panner = context.createStereoPanner();
      input.connect(panner).connect(buses[bus]);
      connectSend(input, reverb, toReverb);
      connectSend(input, delay, toDelay);

      const width = context.createGain();
      width.gain.value = wander;
      if (wander) {
        const lfo = context.createOscillator();
        lfo.frequency.value = 0.35;
        lfo.connect(width).connect(panner.pan);
        lfo.start();
      }
      const created = {
        input,
        setWidth(amount, time) {
          panner.pan.setTargetAtTime(pan * amount, time, 0.05);
          width.gain.setTargetAtTime(wander * amount, time, 0.05);
        },
      };
      created.setWidth(mastered ? 1 : 0, context.currentTime);
      return created;
    }

    /** Eingang für fremde Klangerzeuger, mit Pegel, Panorama und Effektanteilen wie in CHANNELS. */
    const createInput = (settings) => createChannel({ bus: 'music', ...settings }).input;

    function connectSend(source, target, amount) {
      if (!amount) return;
      const send = context.createGain();
      send.gain.value = amount;
      source.connect(send).connect(target);
    }

    /** Station 12: ohne Mix klingt alles trocken, mittig und dumpf, mit Mix räumlich, breit und offen. */
    function setMastered(value, time = context.currentTime) {
      mastered = value;
      wet.gain.setTargetAtTime(value ? wetness : 0, time, 0.05);
      tone.gain.setTargetAtTime(value ? 1.5 : -7, time, 0.05);
      channels.forEach((entry) => entry.setWidth(value ? 1 : 0, time));
    }

    /** Anteil von Hall und Echo im fertigen Mix, 1 ist normal. */
    function setWetness(value, time = context.currentTime) {
      wetness = value;
      if (mastered) wet.gain.setTargetAtTime(value, time, 0.05);
    }

    /** Sidechain: Bei jeder Kick geht die Musik kurz zurück und macht ihr Platz. */
    function duck(time) {
      if (!mastered || !isDucking) return;
      const { gain } = buses.music;
      gain.setValueAtTime(1, time);
      gain.linearRampToValueAtTime(DUCK_DEPTH, time + 0.012);
      gain.linearRampToValueAtTime(1, time + DUCK_RECOVERY);
    }

    /** Filter-Sweep: Alles wird dumpf und ist danach schlagartig wieder offen. */
    function sweep(time, duration) {
      const { frequency } = curtain;
      frequency.setValueAtTime(CURTAIN.start, time);
      frequency.exponentialRampToValueAtTime(CURTAIN.closed, time + duration * 0.96);
      frequency.setValueAtTime(curtainRest, time + duration);
    }

    /** Dauerhaft dumpf wie eine alte Platte. Ohne Angabe wieder offen. */
    function muffle(cutoff = CURTAIN.open) {
      curtainRest = cutoff;
      curtain.frequency.setTargetAtTime(cutoff, context.currentTime, 0.05);
    }

    /** Blendet den Ausgang bis `end` aus und direkt danach wieder ein. */
    function dip(end) {
      const { gain } = output;
      gain.cancelScheduledValues(context.currentTime);
      gain.setValueAtTime(OUTPUT_LEVEL, context.currentTime);
      gain.linearRampToValueAtTime(0, end);
      gain.linearRampToValueAtTime(OUTPUT_LEVEL, end + 0.05);
      buses.music.gain.cancelScheduledValues(context.currentTime);
      buses.music.gain.setValueAtTime(1, end);
      curtain.frequency.cancelScheduledValues(context.currentTime);
      curtain.frequency.setValueAtTime(curtainRest, end);
    }

    /** Das Echo läuft im Takt mit: drei Sechzehntel, also eine punktierte Achtel. */
    function setTempo(tempo) {
      delay.delayTime.setTargetAtTime((60 / tempo / 4) * 3, context.currentTime, 0.05);
    }

    setMastered(false);
    return {
      sum: curtain, // vor dem Limiter: Hier lässt sich messen, ob der Mix ohne ihn übersteuern würde.
      channel, createInput, setMastered, setWetness, setTempo, duck, sweep, muffle, dip, analyser,
      setDucking: (value) => { isDucking = value; },
    };
  }

  function createEcho(context, output) {
    const input = context.createDelay(1);
    input.delayTime.value = ECHO_TIME;
    const feedback = context.createGain();
    feedback.gain.value = 0.36;
    const damping = context.createBiquadFilter();
    damping.type = 'lowpass';
    damping.frequency.value = 2600;
    input.connect(damping).connect(feedback).connect(input);
    damping.connect(output);
    return input;
  }

  function createNoiseBuffer(context, seconds) {
    const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  /** Schallplattenknistern: leises Rauschen und zufällig verteilte Knackser. */
  function createCrackleBuffer(context, seconds) {
    const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const isClick = Math.random() < 9 / context.sampleRate;
      data[i] = (data[i - 1] ?? 0) * 0.55 + (Math.random() - 0.5) * 0.05 + (isClick ? Math.random() * 1.6 - 0.8 : 0);
    }
    return buffer;
  }

  /** Künstlicher Hallraum: Rauschen, das exponentiell ausklingt, links und rechts verschieden. */
  function createReverbImpulse(context, seconds) {
    const length = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(2, length, context.sampleRate);
    for (let side = 0; side < 2; side++) {
      const data = buffer.getChannelData(side);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.2;
    }
    return buffer;
  }

  window.Studio.createSynth = createSynth;
})();
