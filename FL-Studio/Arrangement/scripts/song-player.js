/*
 * Spielt ein Arrangement: Aus Stelle, Spuren und Übergängen wird, was in einem Sechzehntel erklingt.
 * Die Noten kommen aus song.js, also aus dem Song der Startseite.
 */
(() => {
  'use strict';

  const { song, songForm } = window.Studio;
  const { TRACKS } = songForm;
  const { STEPS_PER_BAR } = song;

  const PREVIEW_BARS = 2;
  const TENSION_BARS = 4; // So lang bauen Riser, Snare-Roll und Filter-Sweep höchstens auf.
  const SILENT_STEPS = 8;
  const FILL = '..gxgxxX';
  const FILL_VELOCITY = { g: 0.3, x: 0.65, X: 1 };
  const ROLL_VELOCITY = { from: 0.4, to: 1.2 };
  // Lauter als im Song der Startseite: Hier sind die Übergänge das, was man hören soll.
  const EFFECT_VELOCITY = { riser: 3.2, crash: 1.4, downlifter: 2.4 };
  const BEAT_VOICES = TRACKS.drums.voices;

  const events = song.patterns.flat();
  const eventsOf = (track) => events.filter(({ voice }) => TRACKS[track].voices.includes(voice));
  const eventsByTrack = Object.fromEntries(Object.keys(TRACKS).map((track) => [track, eventsOf(track)]));

  const playedBars = ({ bars }, mode) => (mode === 'preview' ? Math.min(PREVIEW_BARS, bars) : bars);

  /**
   * Welcher Abschnitt spielt im soundsovielten Takt seit dem Start?
   * @returns {{ index, bar, count } | null} `count` sind die gespielten Takte des Abschnitts, `null` heißt Ende
   */
  function locate(sections, { mode, start = 0 }, barsSinceStart) {
    let bar = barsSinceStart;
    for (let index = start; index < sections.length; index++) {
      const count = playedBars(sections[index], mode);
      if (bar < count) return { index, bar, count };
      bar -= count;
    }
    return null;
  }

  /** Stelle auf der Strecke. In der Vorschau fährt der Zug schneller, damit er nichts auslässt. */
  function trackPosition(sections, { index, bar, count }, step) {
    const before = songForm.barsOf(sections.slice(0, index));
    return before + ((bar + step / STEPS_PER_BAR) / count) * sections[index].bars;
  }

  /** Erst Viertel, dann Achtel, zuletzt Sechzehntel. */
  function rollHits(stepsLeft, length) {
    const spacing = stepsLeft <= STEPS_PER_BAR ? 1 : stepsLeft <= 2 * STEPS_PER_BAR ? 2 : 4;
    if ((length - stepsLeft) % spacing) return [];
    const progress = 1 - stepsLeft / length;
    return [{ voice: 'snare', length: 1, velocity: ROLL_VELOCITY.from + (ROLL_VELOCITY.to - ROLL_VELOCITY.from) * progress }];
  }

  function fillHits(step) {
    const symbol = FILL[step - (STEPS_PER_BAR - FILL.length)];
    return symbol && symbol !== '.' ? [{ voice: 'snare', length: 1, velocity: FILL_VELOCITY[symbol] }] : [];
  }

  /** Was auf die Eins fällt, gehört zum Übergang aus dem vorigen Abschnitt. */
  function entryHits(previous, count) {
    if (!previous) return [];
    return [
      { name: 'crash', voice: 'crash', length: STEPS_PER_BAR, velocity: EFFECT_VELOCITY.crash },
      { name: 'downlifter', voice: 'downlifter', length: Math.min(count, TENSION_BARS) * STEPS_PER_BAR, velocity: EFFECT_VELOCITY.downlifter },
    ].filter(({ name }) => previous.exit.includes(name));
  }

  /**
   * @param {number} loopBar Takt im viertaktigen Loop
   * @returns {{ hits: object[], sweep: number }} Töne mit Länge in Schritten, dazu die Länge eines beginnenden Filter-Sweeps
   */
  function stepEvents(sections, { index, bar, count }, loopBar, step) {
    const section = sections[index];
    const has = (name) => index < sections.length - 1 && section.exit.includes(name);
    const stepsLeft = (count - bar) * STEPS_PER_BAR - step;
    const untilSilence = stepsLeft - (has('silence') ? SILENT_STEPS : 0);
    if (untilSilence <= 0) return { hits: [], sweep: 0 };

    const tension = Math.min(count, TENSION_BARS) * STEPS_PER_BAR;
    const isRolling = has('roll') && stepsLeft <= tension;
    const isFilling = has('fill') && !isRolling && stepsLeft <= FILL.length;
    // Während Wirbel oder Fill macht der normale Beat Platz.
    const isBeatResting = (isRolling && stepsLeft <= STEPS_PER_BAR) || isFilling;

    const hits = section.tracks.flatMap((track) => eventsByTrack[track])
      .filter((event) => event.bar === loopBar && event.step === step)
      .filter(({ voice }) => !(isBeatResting && BEAT_VOICES.includes(voice)));
    if (isRolling) hits.push(...rollHits(stepsLeft, tension));
    if (isFilling) hits.push(...fillHits(step));
    if (has('riser') && stepsLeft === tension) hits.push({ voice: 'riser', length: tension, velocity: EFFECT_VELOCITY.riser });
    if (bar === 0 && step === 0) hits.push(...entryHits(sections[index - 1], count));

    return {
      hits: hits.map((hit) => ({ ...hit, length: Math.min(hit.length, untilSilence) })),
      sweep: has('sweep') && stepsLeft === tension ? tension : 0,
    };
  }

  /**
   * Für den Taktgeber: plant einen Schritt und meldet, wo der Song gerade steht.
   * @param {{ sections, mode, start }} tour was gespielt wird, wie ausführlich und ab welchem Abschnitt
   */
  function planSongStep(synth, tour, { position, time, duration }) {
    const barsSinceStart = Math.floor(position / STEPS_PER_BAR);
    const step = position % STEPS_PER_BAR;
    const place = locate(tour.sections, tour, barsSinceStart);
    if (!place) return { isEnd: true };
    const { hits, sweep } = stepEvents(tour.sections, place, barsSinceStart % song.BARS, step);
    const swungTime = time + (step % 2 ? duration * song.SWING : 0);
    hits.forEach((hit) => synth.play(hit.voice, { ...hit, time: swungTime, duration: hit.length * duration }));
    if (sweep) synth.sweep(time, sweep * duration);
    return { place, step };
  }

  window.Studio.songPlayer = { locate, trackPosition, stepEvents, planSongStep, playedBars };
})();
