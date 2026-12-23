/*
 * Der Aufbau des Songs als Flugplan: sechs Teile, vier Spuren, jede Spur ist in jedem Teil an oder aus.
 * Je mehr Triebwerke brennen, desto schneller steigt die Rakete.
 */
(() => {
  'use strict';

  const { tracks } = window.Studio.blueprints;

  const sections = [
    { label: 'Intro', bars: 4 }, { label: 'Strophe 1', bars: 8 }, { label: 'Refrain 1', bars: 8 },
    { label: 'Strophe 2', bars: 8 }, { label: 'Refrain 2', bars: 8 }, { label: 'Outro', bars: 4 },
  ].map((section, index, all) => ({ ...section, start: all.slice(0, index).reduce((sum, { bars }) => sum + bars, 0) }));
  const [INTRO, VERSE_1, CHORUS_1, VERSE_2, CHORUS_2, OUTRO] = sections.keys();
  const TOTAL_BARS = sections.at(-1).start + sections.at(-1).bars;

  /** Steigen pro Takt bei null bis vier Triebwerken. */
  const CLIMB = [0.5, 2, 3, 4, 5.2];

  const on = true;
  const off = false;
  const createPlan = () => ({
    drums: [off, on, on, on, on, off],
    bass: [off, on, on, on, on, off],
    chords: [on, on, on, on, on, on],
    melody: [off, off, on, off, on, off],
  });

  const activeTracks = (plan, section) => tracks.map(({ name }) => name).filter((name) => plan[name][section]);
  const sectionAt = (bar) => sections.findLastIndex(({ start }) => bar >= start);
  const toggle = (plan, track, section) => ({ ...plan, [track]: plan[track].map((value, index) => (index === section ? !value : value)) });

  /** Flughöhe nach `bar` Takten, auch mit Nachkommastellen. */
  function altitudeAt(plan, bar) {
    return sections.reduce((height, { start, bars }, index) => {
      const flown = Math.min(Math.max(bar - start, 0), bars);
      return height + flown * CLIMB[activeTracks(plan, index).length];
    }, 0);
  }

  const secondsOf = (tempo) => (TOTAL_BARS * 4 * 60) / tempo;
  const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;

  /** Vier Fragen an den Aufbau. Faustregeln, keine Gesetze. */
  function review(plan) {
    const count = (section) => activeTracks(plan, section).length;
    const isSame = (first, second) => tracks.every(({ name }) => plan[name][first] === plan[name][second]);
    return [
      {
        isGood: count(INTRO) > 0 && count(INTRO) < count(CHORUS_1),
        good: 'Das Intro macht neugierig und verrät nicht alles.',
        tip: count(INTRO) ? 'Das Intro ist schon so voll wie der Refrain. Lass etwas weg.' : 'Im Intro ist es still. Eine Spur reicht, um neugierig zu machen.',
      },
      {
        isGood: count(CHORUS_1) > count(VERSE_1) && count(CHORUS_2) > count(VERSE_2),
        good: 'Beide Refrains sind voller als die Strophe davor.',
        tip: 'Ein Refrain hebt nicht ab. Nimm davor in der Strophe eine Spur heraus.',
      },
      {
        isGood: !isSame(VERSE_1, VERSE_2),
        good: 'Strophe 2 bringt etwas Neues.',
        tip: 'Strophe 2 ist genau wie Strophe 1. Gib ihr eine Spur mehr oder eine weniger.',
      },
      {
        isGood: count(OUTRO) > 0 && count(OUTRO) < count(CHORUS_2),
        good: 'Das Outro lässt den Song ausklingen.',
        tip: count(OUTRO) ? 'Das Outro ist so voll wie der Refrain. So klingt das Ende abgeschnitten.' : 'Im Outro ist es still. Lass eine Spur ausklingen.',
      },
    ];
  }

  window.Studio.flightPlan = { sections, TOTAL_BARS, OUTRO, createPlan, activeTracks, sectionAt, toggle, altitudeAt, secondsOf, formatTime, review };
})();
