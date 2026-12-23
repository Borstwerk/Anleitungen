/*
 * Bausteine eines Songs: Spuren, Abschnitte, Übergänge und fertige Formen.
 *
 * Ein Abschnitt: { type, bars, tracks, exit }
 *   tracks: Namen der Spuren, die spielen. exit: Übergänge in den nächsten Abschnitt.
 */
(() => {
  'use strict';

  const BEATS_PER_BAR = 4;

  /** `weight` ist eine Faustregel, wie viel Energie die Spur bringt, `voices` sind ihre Klänge aus dem Song der Startseite. */
  const TRACKS = {
    drums: { label: 'Drums', weight: 2, color: '#e2572b', voices: ['kick', 'rim', 'clap'] },
    bass: { label: 'Bass', weight: 2, color: '#b79bd3', voices: ['bass'] },
    hats: { label: 'Hi-Hats', weight: 1, color: '#e9ab22', voices: ['hat', 'openHat'] },
    chords: { label: 'Akkorde', weight: 1, color: '#7fb2cf', voices: ['piano'] },
    melody: { label: 'Melodie', weight: 1.5, color: '#e8759c', voices: ['lead'] },
    extra: { label: 'Extras', weight: 1.5, color: '#a9d6bf', voices: ['strings', 'choir', 'congaHigh', 'congaLow', 'shaker'] },
  };
  const TRACK_NAMES = Object.keys(TRACKS);
  const MAX_ENERGY = TRACK_NAMES.reduce((sum, name) => sum + TRACKS[name].weight, 0);

  /** Reihenfolge wie im Song: erst was vor der Grenze passiert, dann was auf die Eins fällt. */
  const TRANSITIONS = {
    riser: 'Riser', roll: 'Snare-Roll', fill: 'Drum-Fill', sweep: 'Filter-Sweep', silence: 'Stille',
    crash: 'Crash', downlifter: 'Downlifter',
  };

  const SECTIONS = {
    intro: { label: 'Intro', bars: 8, tracks: 'hats chords', about: 'Lädt ein und zeigt die Stimmung. Wenige Spuren. Im Club länger, damit DJs mischen können.' },
    verse: { label: 'Strophe', bars: 16, tracks: 'drums bass hats chords', about: 'Erzählt die Geschichte. Lass Platz für den Gesang: Drums und Bass tragen, die Melodie hält sich zurück.' },
    pre: { label: 'Pre-Chorus', short: 'Pre', bars: 8, tracks: 'bass hats chords', about: 'Baut Spannung zum Refrain auf. Die Kick wegzulassen wirkt sofort.' },
    chorus: { label: 'Refrain', bars: 16, tracks: 'drums bass hats chords melody', about: 'Der Teil zum Mitsingen. Fast alles spielt, die Melodie steht vorn.' },
    hook: { label: 'Hook', bars: 8, tracks: 'drums bass hats chords melody', about: 'Im Hip-Hop der Refrain: kurz und eingängig. Die Zeile, die hängen bleibt.' },
    bridge: { label: 'Bridge', bars: 8, tracks: 'chords extra', about: 'Etwas Neues kurz vor Schluss, oft ohne Drums. Danach klingt der letzte Refrain wieder frisch.' },
    break: { label: 'Break', bars: 16, tracks: 'chords melody', about: 'Drums und Bass raus, Raum zum Atmen. Oft bleibt die Melodie allein.' },
    build: { label: 'Build-up', bars: 8, tracks: 'hats chords melody', about: 'Steigert zum Drop. Hier arbeiten vor allem die Übergänge: Riser, Snare-Roll, Stille.' },
    drop: { label: 'Drop', bars: 16, tracks: 'drums bass hats chords melody', about: 'Der Höhepunkt der elektronischen Musik. Drums und Bass stehen vorn.' },
    outro: { label: 'Outro', bars: 8, tracks: 'drums chords', about: 'Klingt aus. Spuren nacheinander herausnehmen oder bewusst hart enden.' },
    loop: { label: 'Loop', bars: 8, tracks: 'drums bass hats chords melody', about: 'Der volle Loop, immer gleich. Nach dem zweiten Durchgang wartet das Ohr auf etwas Neues.' },
  };

  const words = (text) => text.split(' ').filter(Boolean);

  /** Ohne Angabe von Spuren gelten die typischen des Abschnitts. */
  function createSection(type, bars = SECTIONS[type].bars, exit = '', tracks = SECTIONS[type].tracks) {
    return { type, bars, tracks: words(tracks), exit: words(exit) };
  }

  const FULL = 'drums bass hats chords melody extra';
  const INTO_DROP = 'riser roll silence crash';

  const FORMS = {
    pop: {
      label: 'Pop',
      sections: [
        ['intro', 8, 'fill'], ['verse', 16, 'fill'], ['pre', 8, 'riser crash'], ['chorus', 16, 'downlifter'],
        ['verse', 16, 'fill'], ['pre', 8, 'riser crash'], ['chorus', 16, 'downlifter'],
        ['bridge', 8, 'riser silence crash'], ['chorus', 16, 'downlifter', FULL], ['outro', 8],
      ],
    },
    edm: {
      label: 'EDM',
      sections: [
        ['intro', 16, 'sweep', 'drums hats'], ['break', 16, 'fill'], ['build', 8, INTO_DROP], ['drop', 16, 'downlifter'],
        ['break', 8, 'fill'], ['build', 8, INTO_DROP], ['drop', 16, 'crash', FULL], ['outro', 16, '', 'drums hats'],
      ],
    },
    hiphop: {
      label: 'Hip-Hop',
      sections: [
        ['intro', 4, 'crash', 'chords'], ['hook', 8, 'fill'], ['verse', 16, 'silence'], ['hook', 8, 'fill'],
        ['verse', 16, 'silence', 'drums bass chords'], ['hook', 8, 'downlifter', FULL], ['outro', 4, '', 'chords'],
      ],
    },
    trap: { label: 'Loop-Falle', sections: Array.from({ length: 6 }, () => ['loop', 8]) },
  };

  const createForm = (name) => FORMS[name].sections.map((entry) => createSection(...entry));

  const energyOf = ({ tracks }) => tracks.reduce((sum, name) => sum + TRACKS[name].weight, 0);
  const barsOf = (sections) => sections.reduce((sum, { bars }) => sum + bars, 0);

  function formatDuration(bars, tempo) {
    const seconds = Math.round((bars * BEATS_PER_BAR * 60) / tempo);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  /** Schaltet einen Eintrag in einer Liste um und hält dabei die feste Reihenfolge ein. */
  const toggled = (list, name, order) => order.filter((entry) => list.includes(entry) !== (entry === name));

  window.Studio.songForm = {
    TRACKS, TRACK_NAMES, MAX_ENERGY, TRANSITIONS, TRANSITION_NAMES: Object.keys(TRANSITIONS), SECTIONS, FORMS, FULL,
    createSection, createForm, energyOf, barsOf, formatDuration, toggled,
  };
})();
