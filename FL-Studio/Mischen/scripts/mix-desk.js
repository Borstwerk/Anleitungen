/*
 * Das Mischpult: je Spur Low-Cut, Kompressor, Regler, Panorama und Hall-Send, am Ende Mono-Schalter und Limiter.
 * Derselbe Aufbau läuft live und im Voraus berechnet, damit die Messwerte zu dem passen, was zu hören ist.
 */
(() => {
  'use strict';

  const { tracks, isAudible } = window.Studio;
  const { filter, gain } = window.Studio.singer;
  const { toFactor } = window.Studio.loudness;
  const { RATE, LENGTH } = window.Studio.stems;

  const GROUND_LEVEL = 1.5; // Dezibel, so übersteuert das Chaos deutlich und der Vorschlag nicht
  const REVERB = { seconds: 1.9, level: 2 };
  const COMPRESSOR = { on: { threshold: -24, ratio: 4 }, off: { threshold: 0, ratio: 1 }, makeup: 10, attack: 0.006, release: 0.16 };
  const LIMITER = { threshold: -2, ratio: 20, ceiling: -1, attack: 0.001, release: 0.1 };
  const LOW_CUT_OFF = 10; // Hertz, so tief hört niemand
  const SMOOTHING = 0.015;

  /** Der Kompressor des Browsers macht von selbst lauter. Das rechnen wir heraus. */
  const automaticGain = ({ threshold, ratio }) => 0.6 * -threshold * (1 - 1 / ratio);

  let impulseNoise = null;
  function createImpulse(context) {
    const length = Math.round(REVERB.seconds * RATE);
    // Einmal würfeln: Live und berechnet sollen denselben Raum haben.
    impulseNoise ??= [0, 1].map(() => new Float32Array(length).map((_, i) => (Math.random() * 2 - 1) * (1 - i / length) ** 3));
    return window.Studio.toAudioBuffer(context, impulseNoise, RATE);
  }

  function createDynamics(context, { threshold, ratio, attack, release }, destination) {
    const node = context.createDynamicsCompressor();
    Object.entries({ threshold, ratio, attack, release, knee: 0 }).forEach(([name, value]) => { node[name].value = value; });
    node.connect(destination);
    return node;
  }

  function createChannel(context, bus, room) {
    const pan = context.createStereoPanner();
    pan.connect(bus);
    const meter = context.createAnalyser();
    meter.fftSize = 1024;
    const fader = gain(context, 0, pan);
    fader.connect(meter);
    const send = gain(context, 0, room);
    fader.connect(send);
    const makeup = gain(context, 1, fader);
    const compressor = createDynamics(context, { ...COMPRESSOR, ...COMPRESSOR.off }, makeup);
    return { input: filter(context, 'highpass', LOW_CUT_OFF, 0, compressor), compressor, makeup, fader, pan, send, meter };
  }

  /** Der Regler sitzt wie in FL Studio hinter den Effekten: Er kann auch nach dem Limiter noch übersteuern. */
  function createMaster(context, destination) {
    const fader = gain(context, 1, destination);
    const meter = context.createAnalyser();
    meter.fftSize = 2048;
    fader.connect(meter);
    const ceiling = context.createWaveShaper();
    ceiling.curve = new Float32Array([-1, 0, 1]).map((value) => value * toFactor(LIMITER.ceiling));
    const limited = gain(context, 0, fader);
    ceiling.connect(limited);
    const limiter = createDynamics(context, LIMITER, gain(context, toFactor(-automaticGain(LIMITER)), ceiling));
    const drive = gain(context, 1, limiter);
    const open = gain(context, 1, fader);
    const input = context.createGain();
    const [stereo, mono] = [context.createGain(), context.createGain()];
    Object.assign(mono, { channelCount: 1, channelCountMode: 'explicit' }); // mischt beide Seiten zu einer
    [stereo, mono].forEach((node) => {
      input.connect(node);
      node.connect(drive);
      node.connect(open);
    });
    return { input, stereo, mono, drive, limited, open, fader, meter };
  }

  /**
   * @param {BaseAudioContext} context
   * @param {AudioNode} destination
   * @param {Record<string, Float32Array>} stems
   */
  function createMixDesk(context, destination, stems) {
    const master = createMaster(context, destination);
    const bus = gain(context, toFactor(GROUND_LEVEL), master.input);
    const reverb = context.createConvolver();
    reverb.buffer = createImpulse(context);
    reverb.connect(gain(context, REVERB.level, bus));
    const channels = Object.fromEntries(tracks.map(({ name }) => [name, createChannel(context, bus, reverb)]));
    const buffers = Object.fromEntries(tracks.map(({ name }) => [name, window.Studio.toAudioBuffer(context, [stems[name]], RATE)]));
    let sources = [];
    let isFresh = true;

    /** Der erste Stand gilt sofort, jede Änderung danach gleitet, damit nichts knackt. */
    function set(parameter, value) {
      if (isFresh) parameter.value = value;
      else parameter.setTargetAtTime(value, context.currentTime, SMOOTHING);
    }

    function apply(mix) {
      tracks.forEach(({ name, lowCut }) => {
        const { level, pan, send, hasLowCut, isCompressed } = mix[name];
        const channel = channels[name];
        const squeeze = isCompressed ? COMPRESSOR.on : COMPRESSOR.off;
        set(channel.input.frequency, hasLowCut ? lowCut : LOW_CUT_OFF);
        set(channel.compressor.threshold, squeeze.threshold);
        set(channel.compressor.ratio, squeeze.ratio);
        set(channel.makeup.gain, isCompressed ? toFactor(COMPRESSOR.makeup - automaticGain(squeeze)) : 1);
        set(channel.fader.gain, isAudible(mix, name) ? toFactor(level) : 0);
        set(channel.pan.pan, pan / 100);
        set(channel.send.gain, send / 100);
      });
      const { level, drive, isMono, isLimited } = mix.master;
      set(master.fader.gain, toFactor(level));
      set(master.stereo.gain, isMono ? 0 : 1);
      set(master.mono.gain, isMono ? 1 : 0);
      set(master.drive.gain, toFactor(drive));
      set(master.limited.gain, isLimited ? 1 : 0);
      set(master.open.gain, isLimited ? 0 : 1);
      isFresh = false;
    }

    /** Startet alle Spuren gemeinsam in Schleife. */
    function start(time = 0) {
      sources = tracks.map(({ name }) => {
        const source = context.createBufferSource();
        Object.assign(source, { buffer: buffers[name], loop: true });
        source.connect(channels[name].input);
        source.start(time);
        return source;
      });
    }

    function stop() {
      sources.forEach((source) => source.stop());
      sources = [];
    }

    const block = new Float32Array(2048);
    function readPeak(meter) {
      const part = block.subarray(0, meter.fftSize);
      meter.getFloatTimeDomainData(part);
      return window.Studio.singer.peakOf(part);
    }

    return {
      apply, start, stop,
      /** Ausschlag jeder Spur und des Masters, 1 entspricht 0 dB. */
      readLevels: () => ({
        master: readPeak(master.meter), ...Object.fromEntries(tracks.map(({ name }) => [name, readPeak(channels[name].meter)])),
      }),
    };
  }

  /** Berechnet eine Mischung ohne Abspielen. `rounds` Durchläufe, zurück kommt der letzte, damit Hallfahnen vom Schleifenende dabei sind. */
  async function renderMix(stems, mix, rounds = 1) {
    const context = new OfflineAudioContext(2, LENGTH * rounds, RATE);
    const desk = createMixDesk(context, context.destination, stems);
    desk.apply(mix);
    desk.start();
    const buffer = await context.startRendering();
    return [0, 1].map((channel) => buffer.getChannelData(channel).slice(LENGTH * (rounds - 1)));
  }

  Object.assign(window.Studio, { createMixDesk, renderMix });
})();
