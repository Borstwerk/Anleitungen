/* Berechnet, wie die Aufnahme an jeder Haltestelle klingt, und misst dabei, was das Gerät zeigen soll. */
(() => {
  'use strict';

  const { singer, takes, vocalChain, vocalPresets, washSteps, waveform } = window.Studio;
  const { RATE, TEMPO } = takes;

  const RAW = { noise: 0.028, hum: 0.1, isDull: true, sharpness: 0.5, parts: takes.PARTS.map(() => ({ breath: 0.12 })) };
  const COLUMNS = 320;
  const LOUDNESS = 0.05;
  const SILENCE = 0.02; // Ausschläge darunter zählen nicht als Gesang

  /** Lautstärke ohne die Bässe, die das Ohr kaum wahrnimmt. */
  async function measureLoudness(samples) {
    const audible = await singer.render(samples.length, (context, destination) => {
      const source = context.createBufferSource();
      source.buffer = window.Studio.toAudioBuffer(context, [samples], RATE);
      source.connect(singer.filter(context, 'highpass', 500, 0, destination));
      source.start();
    });
    return singer.energyOf(audible);
  }

  /** Macht alle Fassungen gleich laut. Lauter klingt sonst automatisch besser. */
  async function balance(channels) {
    const factor = LOUDNESS / await measureLoudness(channels[0]);
    return channels.map((samples) => singer.scaled(samples, factor));
  }

  /** Um wie viel Dezibel der Kompressor je Spalte leiser macht, bezogen auf die leiseste Stelle des Gesangs. */
  function measureReduction(before, after) {
    const change = before.map((value, index) => (value > SILENCE ? 20 * Math.log10(value / Math.max(after[index], 1e-4)) : -Infinity));
    const least = Math.min(...change.filter(Number.isFinite));
    return change.map((value) => (Number.isFinite(value) ? value - least : 0));
  }

  /** Streckt Werte so, dass der größte 1 ist. */
  const toFullScale = (values) => values.map((value) => value / Math.max(...values));

  /** @returns {Promise<object>} `steps` mit `channels` und `columns` je Haltestelle, dazu Mund und Kompressor im Zeitverlauf */
  async function createWashCycle() {
    const raw = await takes.renderVoice(RAW);
    const clean = await takes.renderVoice({ sharpness: 0 });
    const steps = [];
    for (let count = 0; count < washSteps.length; count++) {
      const settings = vocalChain.limitTo(vocalPresets.pop.settings, count);
      const channels = await balance(await vocalChain.renderChain(raw, settings, { rate: RATE, beat: 60 / TEMPO }));
      steps.push({ channels, columns: waveform.measureColumns(channels[0], COLUMNS) });
    }
    const loudest = Math.max(...steps.flatMap(({ columns }) => columns));
    const find = (name) => steps[washSteps.findIndex((step) => step.name === name)];
    return {
      steps, loudest,
      mouth: toFullScale(waveform.measureColumns(clean, COLUMNS)),
      reduction: measureReduction(find('deesser').columns, find('compressor').columns),
    };
  }

  window.Studio.washCycle = { RAW, createWashCycle };
})();
