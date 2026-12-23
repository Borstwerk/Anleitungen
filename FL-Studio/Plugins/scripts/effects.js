/*
 * Die Effekte der sechs Pedale. Jeder nimmt einen AudioContext, live oder zum Vorausberechnen.
 * `create(context, options)` liefert { input, output, set(amount) }, das Stottern zusätzlich `sync(startTime)`.
 */
(() => {
  'use strict';

  const { sources, stutterRate, singer } = window.Studio;
  const { filter, gain } = singer;
  const { BEAT } = sources;

  const GLIDE = 0.02; // Sekunden, damit Regler nicht knacken
  const glide = (parameter, value, context) => parameter.setTargetAtTime(value, context.currentTime, GLIDE);
  const mixDown = (context, value) => { const node = context.createGain(); node.gain.value = value; return node; };

  /* ---------- Igel ---------- */

  function saturation(drive) {
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(drive * (i / 1024 - 1));
    return curve;
  }

  function createDistortion(context) {
    const output = mixDown(context, 1);
    const shaper = context.createWaveShaper();
    shaper.oversample = '4x';
    shaper.connect(filter(context, 'lowpass', 6500, 0, output));
    return {
      input: shaper, output,
      set(amount) {
        const drive = 1.5 + 45 * amount ** 2;
        shaper.curve = saturation(drive);
        glide(output.gain, 0.62 / drive ** 0.46, context); // etwa so laut wie ohne Pedal
      },
    };
  }

  /* ---------- Wal ---------- */

  function createFilter(context) {
    const output = mixDown(context, 1);
    const sieve = filter(context, 'lowpass', 1000, 5, output);
    return { input: sieve, output, set(amount) { glide(sieve.frequency, 200 * 50 ** amount, context); } };
  }

  /* ---------- Frösche ---------- */

  function createChorus(context) {
    const input = mixDown(context, 1);
    const output = mixDown(context, 0.72);
    input.connect(output);
    const depths = [[0.017, 0.43, -0.9], [0.024, 0.31, 0.9]].map(([time, speed, side]) => {
      const voice = context.createDelay(0.1);
      voice.delayTime.value = time;
      const sway = context.createOscillator();
      sway.frequency.value = speed;
      const depth = context.createGain();
      sway.connect(depth).connect(voice.delayTime);
      sway.start();
      const pan = context.createStereoPanner();
      pan.pan.value = side;
      input.connect(voice).connect(pan).connect(output);
      return depth;
    });
    return { input, output, set(amount) { depths.forEach((depth) => glide(depth.gain, 0.0008 + amount * 0.0055, context)); } };
  }

  /* ---------- Specht ---------- */

  /**
   * Ein Schlag als Steuersignal. Kanal 1 ist die Verzögerung: Sie springt mit jedem Stück eins weiter zurück,
   * dadurch ist immer wieder das erste Stück zu hören. Kanal 2 blendet an den Sprüngen kurz aus, sonst knackt es.
   */
  function createStutterPattern(context, slices) {
    const { sampleRate } = context;
    const buffer = context.createBuffer(2, Math.round(BEAT * sampleRate), sampleRate);
    const [delay, level] = [buffer.getChannelData(0), buffer.getChannelData(1)];
    const slice = BEAT / slices;
    const fade = 0.004;
    for (let i = 0; i < buffer.length; i++) {
      const time = i / sampleRate;
      const index = Math.min(Math.floor(time / slice), slices - 1);
      const within = time - index * slice;
      delay[i] = index * slice;
      level[i] = Math.max(0, Math.min(1, within / fade, (slice - within) / fade));
    }
    return buffer;
  }

  function createStutter(context) {
    const memory = context.createDelay(2);
    memory.delayTime.value = 0;
    const output = mixDown(context, 0);
    memory.connect(output);
    let pattern = null;
    let slices = 0;
    let loopStart = 0;

    function restart() {
      pattern?.stop();
      pattern?.disconnect();
      pattern = context.createBufferSource();
      Object.assign(pattern, { buffer: createStutterPattern(context, slices), loop: true });
      const splitter = context.createChannelSplitter(2);
      pattern.connect(splitter);
      splitter.connect(memory.delayTime, 0);
      splitter.connect(output.gain, 1);
      const now = Math.max(context.currentTime, loopStart);
      pattern.start(now, (now - loopStart) % BEAT);
    }

    return {
      input: memory, output,
      set(amount) {
        const next = stutterRate(amount).slices;
        if (next === slices) return;
        slices = next;
        restart();
      },
      /** Richtet das Raster am Anfang der Schleife aus. */
      sync(startTime) {
        loopStart = startTime;
        restart();
      },
    };
  }

  /* ---------- Papageien ---------- */

  function createDelay(context) {
    const input = mixDown(context, 1);
    const output = mixDown(context, 0.9);
    input.connect(output);
    const line = context.createDelay(2);
    line.delayTime.value = BEAT * 0.75;
    const feedback = gain(context, 0, line);
    const repeats = gain(context, 0, output);
    const tone = filter(context, 'lowpass', 3800, 0, feedback);
    input.connect(line);
    line.connect(tone);
    tone.connect(repeats);
    return {
      input, output,
      set(amount) {
        glide(feedback.gain, amount * 0.78, context);
        glide(repeats.gain, 0.25 + amount * 0.5, context);
      },
    };
  }

  /* ---------- Fledermaus ---------- */

  /** Nachhall einer Höhle: Rauschen, das in 2,6 Sekunden verklingt. */
  function createCave(context) {
    const { sampleRate } = context;
    const buffer = context.createBuffer(2, 2.6 * sampleRate, sampleRate);
    [0, 1].forEach((channel) => {
      const samples = buffer.getChannelData(channel);
      let smooth = 0;
      samples.forEach((_, i) => {
        const age = i / samples.length;
        smooth += (Math.random() * 2 - 1 - smooth) * (0.65 - 0.5 * age); // Höhen verklingen zuerst
        samples[i] = smooth * (1 - age) ** 3;
      });
    });
    return buffer;
  }

  function createReverb(context) {
    const input = mixDown(context, 1);
    const output = mixDown(context, 1);
    const direct = gain(context, 1, output);
    const cave = context.createConvolver();
    cave.buffer = createCave(context);
    const echo = gain(context, 0, output);
    input.connect(direct);
    input.connect(filter(context, 'highpass', 220, 0, cave)); // Bässe würden die Höhle zudröhnen
    cave.connect(echo);
    return {
      input, output,
      set(amount) {
        glide(direct.gain, 1 - amount * 0.55, context);
        glide(echo.gain, amount * 1.5, context);
      },
    };
  }

  const FACTORIES = {
    distortion: createDistortion, filter: createFilter, chorus: createChorus, stutter: createStutter, delay: createDelay, reverb: createReverb,
  };

  /** @param {string} name Name eines Pedals */
  window.Studio.createEffect = (name, context) => FACTORIES[name](context);
})();
