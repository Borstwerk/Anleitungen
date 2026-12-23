/*
 * Die Gesangskette: Hochpass, EQ, De-Esser, Kompressor, dazu Hall und Echo als Sends.
 * Läuft live und im Voraus berechnet, damit die Anzeige dasselbe zeigt, was zu hören ist.
 */
(() => {
  'use strict';

  const { filter, gain } = window.Studio.singer;

  const MODULES = ['highpass', 'eq', 'deesser', 'compressor', 'reverb', 'delay'];
  const SPLIT = 5000; // Hertz. Darüber arbeitet der De-Esser.
  const FLAT_Q = -6.02; // Dezibel. Zwei solche Filter ergeben zusammen wieder das ganze Signal.
  const NEUTRAL = { highpass: 10, threshold: 0, ratio: 1 };
  const SMOOTHING = 0.02;

  const toFactor = (decibels) => 10 ** (decibels / 20);

  /** Der Kompressor des Browsers macht von selbst lauter. Das rechnen wir heraus, sonst täuscht der Vergleich. */
  const automaticGain = ({ threshold, ratio }) => 0.6 * -threshold * (1 - 1 / ratio);

  /** Schaltet nur die ersten `count` Module ein. */
  const limitTo = (settings, count) => Object.fromEntries(
    MODULES.map((name, index) => [name, { ...settings[name], isOn: settings[name].isOn && index < count }]));

  function createImpulse(context, seconds) {
    const buffer = context.createBuffer(2, Math.round(context.sampleRate * seconds), context.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = buffer.getChannelData(channel);
      for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 2.6;
    }
    return buffer;
  }

  function createCompressor(context, attack, release) {
    const node = context.createDynamicsCompressor();
    node.knee.value = 0;
    node.attack.value = attack;
    node.release.value = release;
    node.threshold.value = NEUTRAL.threshold;
    node.ratio.value = NEUTRAL.ratio;
    return node;
  }

  /** @param {number} beat Länge eines Schlags in Sekunden, für das Echo im Takt */
  function createVocalChain(context, destination, beat) {
    const output = gain(context, 1, destination);
    const makeup = gain(context, 1, output);
    const compressor = createCompressor(context, 0.005, 0.15);
    compressor.connect(makeup);

    // De-Esser: nur die Höhen laufen durch den Kompressor. Der zweite hält die Tiefen gleich lang auf.
    const highs = createCompressor(context, 0.001, 0.05);
    const highsGain = gain(context, -1, compressor);
    const lows = createCompressor(context, 0.001, 0.05);
    highs.connect(highsGain);
    lows.connect(compressor);
    const deesser = gain(context, 1, filter(context, 'highpass', SPLIT, FLAT_Q, highs));
    deesser.connect(filter(context, 'lowpass', SPLIT, FLAT_Q, lows));

    const air = filter(context, 'highshelf', 9000, 0, deesser);
    const presence = filter(context, 'peaking', 4000, 1, air);
    const mud = filter(context, 'peaking', 300, 1.1, presence);
    const highpass = [filter(context, 'highpass', NEUTRAL.highpass, 0, mud)];
    highpass.unshift(filter(context, 'highpass', NEUTRAL.highpass, 0, highpass[0]));

    const reverb = context.createConvolver();
    reverb.connect(output);
    const reverbSend = gain(context, 0, filter(context, 'highpass', 300, 0, reverb));
    const echo = context.createDelay(2);
    echo.delayTime.value = beat;
    echo.connect(output);
    echo.connect(gain(context, 0.38, echo));
    const echoSend = gain(context, 0, filter(context, 'bandpass', 1700, 0.6, echo));
    makeup.connect(reverbSend);
    makeup.connect(echoSend);
    let reverbLength = null;

    /** `isInstant` setzt Werte ohne Übergang, für Berechnungen im Voraus. */
    function apply(settings, isInstant = false) {
      const set = (param, value) => {
        if (isInstant) param.value = value;
        else param.setTargetAtTime(value, context.currentTime, SMOOTHING);
      };
      const { eq } = settings;
      highpass.forEach((node) => set(node.frequency, settings.highpass.isOn ? settings.highpass.frequency : NEUTRAL.highpass));
      set(mud.gain, eq.isOn ? eq.mud : 0);
      set(presence.gain, eq.isOn ? eq.presence : 0);
      set(air.gain, eq.isOn ? eq.air : 0);
      setCompressor(set, highs, highsGain, settings.deesser.isOn ? { ...settings.deesser, ratio: 12, makeup: 0 } : null, -1);
      setCompressor(set, compressor, makeup, settings.compressor.isOn ? settings.compressor : null, 1);
      set(reverbSend.gain, settings.reverb.isOn ? settings.reverb.send / 100 : 0);
      set(echoSend.gain, settings.delay.isOn ? settings.delay.send / 100 : 0);
      if (settings.reverb.length !== reverbLength) {
        reverbLength = settings.reverb.length;
        reverb.buffer = createImpulse(context, reverbLength);
      }
    }

    /** `sign` dreht das Signal um. Das brauchen die Höhen, damit sie wieder zu den Tiefen passen. */
    function setCompressor(set, node, after, settings, sign) {
      const { threshold, ratio, makeup: extra } = settings ?? { ...NEUTRAL, makeup: 0 };
      set(node.threshold, threshold);
      set(node.ratio, ratio);
      set(after.gain, sign * toFactor(extra - automaticGain({ threshold, ratio })));
    }

    return {
      input: highpass[0],
      /** Stimme mit Hall und Echo. */
      output,
      apply,
      /** Um wie viel Dezibel De-Esser und Kompressor gerade leiser machen. */
      reductions: () => ({ deesser: -highs.reduction, compressor: -compressor.reduction }),
    };
  }

  /**
   * Rechnet eine Aufnahme durch die Kette. Zwei Runden, damit der Ausklang wie in der Schleife im Anfang liegt.
   * @returns {Promise<Float32Array[]>} linker und rechter Kanal
   */
  async function renderChain(samples, settings, { rate, beat }) {
    const context = new OfflineAudioContext(2, samples.length * 2, rate);
    const chain = createVocalChain(context, context.destination, beat);
    chain.apply(settings, true);
    const source = context.createBufferSource();
    source.buffer = window.Studio.toAudioBuffer(context, [samples], rate);
    source.loop = true;
    source.connect(chain.input);
    source.start();
    const result = await context.startRendering();
    return [0, 1].map((channel) => result.getChannelData(channel).subarray(samples.length));
  }

  window.Studio.vocalChain = { MODULES, limitTo, createVocalChain, renderChain };
})();
