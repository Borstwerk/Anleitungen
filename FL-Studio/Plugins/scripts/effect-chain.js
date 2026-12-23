/* Steckt die Effekte in einer frei wählbaren Reihenfolge hintereinander, live oder im Voraus berechnet. */
(() => {
  'use strict';

  const { pedals, sources, createEffect, toAudioBuffer } = window.Studio;

  const DIP = 0.018; // kurze Pause beim Umstecken, in Sekunden
  const LEVEL_SCALE = 1.7; // übliche Spitzen liegen bei 0,5, die Tiere sollen den ganzen Weg ausnutzen

  function attachMeter(node) {
    const meter = node.context.createAnalyser();
    meter.fftSize = 1024;
    node.connect(meter);
    return meter;
  }

  /**
   * @param {BaseAudioContext} context
   * @param {AudioNode} destination
   */
  function createEffectChain(context, destination) {
    const input = context.createGain();
    const output = context.createGain();
    output.connect(destination);
    const effects = Object.fromEntries(pedals.map(({ name }) => {
      const effect = createEffect(name, context);
      return [name, { ...effect, meter: attachMeter(effect.output) }];
    }));
    const ends = { input: attachMeter(input), output: attachMeter(output) };
    let route = null; // Namen der wachen Pedale, durch die der Ton gerade läuft

    function plug(names) {
      input.disconnect();
      input.connect(ends.input);
      Object.values(effects).forEach(({ output: end, meter }) => { end.disconnect(); end.connect(meter); });
      const last = names.reduce((from, name) => {
        from.connect(effects[name].input);
        return effects[name].output;
      }, input);
      last.connect(output);
    }

    /**
     * @param {{ name: string, isAwake: boolean, amount: number }[]} order alle Pedale von vorn nach hinten
     */
    function apply(order) {
      order.forEach(({ name, amount }) => effects[name].set(amount));
      const names = order.filter(({ isAwake }) => isAwake).map(({ name }) => name);
      if (route && names.join() === route.join()) return;
      const isFirst = !route;
      route = names;
      if (isFirst) {
        plug(names);
        return;
      }
      output.gain.setTargetAtTime(0, context.currentTime, DIP / 4);
      setTimeout(() => {
        plug(route);
        output.gain.setTargetAtTime(1, context.currentTime, DIP / 4);
      }, DIP * 1000);
    }

    const block = new Float32Array(1024);
    function readLevel(meter) {
      meter.getFloatTimeDomainData(block);
      return Math.min(1, window.Studio.singer.peakOf(block) * LEVEL_SCALE);
    }

    /** Pegel am Eingang, am Ausgang und hinter jedem Pedal, 0 bis 1. */
    const readLevels = () => ({
      input: readLevel(ends.input), output: readLevel(ends.output),
      levels: Object.fromEntries(Object.entries(effects).map(([name, { meter }]) => [name, readLevel(meter)])),
    });

    return { input, apply, readLevels, sync(startTime) { effects.stutter.sync(startTime); } };
  }

  /**
   * Schickt eine Aufnahme durch eine Kette. Gerechnet werden zwei Durchläufe, damit Echo und Hall
   * vom Ende der Schleife schon am Anfang zu hören sind.
   * @param {Float32Array} samples
   * @param {{ name: string, amount: number }[]} steps
   */
  async function renderThrough(samples, steps) {
    const context = new OfflineAudioContext(2, samples.length * 2, sources.RATE);
    const chain = createEffectChain(context, context.destination);
    chain.apply([
      ...steps.map((step) => ({ ...step, isAwake: true })),
      ...pedals.filter(({ name }) => !steps.some((step) => step.name === name)).map(({ name, amount }) => ({ name, amount, isAwake: false })),
    ]);
    const source = context.createBufferSource();
    Object.assign(source, { buffer: toAudioBuffer(context, [samples], sources.RATE), loop: true });
    source.connect(chain.input);
    source.start();
    const rendered = await context.startRendering();
    return [0, 1].map((channel) => rendered.getChannelData(channel).slice(samples.length));
  }

  Object.assign(window.Studio, { createEffectChain, renderThrough });
})();
