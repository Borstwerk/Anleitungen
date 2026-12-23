/* Übersetzt eine Stelle der Nummer in Haltungen: Wer schwingt wie weit, wer singt, wer trägt die Kugel? Für 3D und flach. */
(() => {
  'use strict';

  const { songs, mouthAt, actRules, actPlaces, songGrid } = window.Studio;
  const { TIMES, settingsAt } = actRules;
  const { TOTAL_STEPS, placeOfA, placeOfB } = actPlaces;

  const AUDIBLE = 0.05;
  const BOTH_LOUD = 0.3;
  const BOUNDARY = TIMES.start + TIMES.length / 2;
  const FUMBLE = 2; // so viele Takte liegt eine fallen gelassene Kugel am Boden
  const ECHO_FADE = 0.7; // Takte

  /** Einmal hin und her je Takt. Auf der Eins ist der Ausschlag zur Mitte am größten. */
  const swingAt = (step) => Math.cos((step / songGrid.STEPS_PER_BAR) * Math.PI * 2);

  const REST_POSE = {
    bar: 0, tempo: actRules.SONG_TEMPO, holder: 'a', hasSecondBall: false, isRubbing: false, echo: 0,
    a: { level: 0, swing: 1, mouth: 0, thin: 0 }, b: { level: 0, swing: 1, mouth: 0, thin: 0 },
  };

  function holderOf(settings, bar, isLate) {
    if (settings.aBass && settings.aLevel > AUDIBLE) return 'a';
    if (!settings.bBass || settings.bLevel <= AUDIBLE) return 'floor';
    // Treffen sich die Trapeze nicht, geht die Übergabe daneben.
    return isLate && bar >= BOUNDARY && bar < BOUNDARY + FUMBLE ? 'floor' : 'b';
  }

  /** @param {number} position Sechzehntel seit dem Anfang, mit Nachkommastellen */
  function poseAt({ act, isClash, isLate }, position) {
    const step = position % TOTAL_STEPS;
    const bar = step / songGrid.STEPS_PER_BAR;
    const settings = settingsAt(act, bar);
    const { aLevel, bLevel } = settings;
    const [aStep, bStep] = [placeOfA(settings, step), placeOfB(step, isLate)];
    const holder = holderOf(settings, bar, isLate);
    const mouth = (song, place, level) => (level > AUDIBLE ? mouthAt(song, place) * Math.min(1, level * 1.6) : 0);
    return {
      bar, tempo: settings.tempo, holder,
      hasSecondBall: holder === 'a' && settings.bBass > 0 && bLevel > AUDIBLE,
      isRubbing: isClash && aLevel > BOTH_LOUD && bLevel > BOTH_LOUD,
      echo: act.name === 'echo' && bar >= BOUNDARY ? Math.exp(-(bar - BOUNDARY) / ECHO_FADE) : 0,
      a: { level: aLevel, swing: swingAt(aStep), mouth: settings.aVoice ? mouth(songs.a, aStep, aLevel) : 0, thin: settings.aThin },
      b: { level: bLevel, swing: swingAt(bStep), mouth: mouth(songs.b, bStep, bLevel), thin: 0 },
    };
  }

  Object.assign(window.Studio, { poseAt, swingAt, REST_POSE });
})();
