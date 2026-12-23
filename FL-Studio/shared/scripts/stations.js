/*
 * Die 16 Tasten der Maschine: 15 Stationen des Lernpfads und eine Taste zum Nachschlagen.
 * Reihenfolge = Lernpfad = Tastennummer. `track` beschreibt, was die Station zum Song beiträgt.
 */
(() => {
  'use strict';

  const groups = {
    start: { label: 'Loslegen', color: '#f0e2c4' },
    build: { label: 'Musik bauen', color: '#ee6a34' },
    voice: { label: 'Stimme', color: '#efa3a6' },
    finish: { label: 'Fertig machen', color: '#a9d6bf' },
    borrow: { label: 'Fremde Musik', color: '#8fbcd6' },
    lookup: { label: 'Nachschlagen', color: '#8d7384' },
  };

  const stations = [
    {
      folder: 'Grundkurs', group: 'start', title: 'Grundkurs', keyLabel: 'Grundkurs',
      lesson: 'Takt, Noten, Akkorde, Mixer: der Überblick über alles, was später kommt.',
      track: 'Kick', trackDetail: 'Ein Schlag auf jede Viertel. Daran hängt der ganze Song.',
    },
    {
      folder: 'Projekte-organisieren', group: 'start', title: 'Projekte organisieren', keyLabel: 'Projekte',
      lesson: 'Ordner, Vorlagen, Versionen und Backups, damit nichts verloren geht.',
      track: 'Rimshot', trackDetail: 'Ein trockener Klick zwischen den Schlägen, der Ordnung hält.',
    },
    {
      folder: 'Erster-Song', group: 'start', title: 'Erster eigener Song', keyLabel: 'Erster Song',
      lesson: 'Von der leeren Datei zur fertigen MP3, in neun Schritten.',
      track: 'Clap', trackDetail: 'Klatscht auf zwei und vier. Ab hier nickt man mit.',
    },
    {
      folder: 'Beats-Drums', group: 'build', title: 'Beats und Drums', keyLabel: 'Beats',
      lesson: 'Swing, Lautstärke und kleine Verschiebungen, die einen Beat lebendig machen.',
      track: 'Hi-Hat', trackDetail: 'Sechzehntel mit Swing, mal lauter, mal leiser.',
    },
    {
      folder: 'Akkorde-Melodien', group: 'build', title: 'Akkorde und Melodien', keyLabel: 'Akkorde',
      lesson: 'Welche Töne zusammenpassen und wie daraus Akkordfolgen werden.',
      track: 'E-Piano', trackDetail: 'Vier Akkorde: Dm9, G13, Cmaj9, Am9.',
    },
    {
      folder: 'Sounddesign', group: 'build', title: 'Sounddesign', keyLabel: 'Sounds',
      lesson: 'Oszillator, Filter, Hüllkurve, LFO: Klänge selbst bauen.',
      track: 'Bass', trackDetail: 'Sägezahn plus Sinus, das Filter öffnet sich bei jedem Ton.',
    },
    {
      folder: 'Arrangement', group: 'build', title: 'Arrangement', keyLabel: 'Aufbau',
      lesson: 'Aus acht Takten einen Song mit Spannung und Übergängen machen.',
      track: 'Becken und Fill', trackDetail: 'Offene Hi-Hat, ein Becken auf die Eins und alle vier Takte ein Wirbel.',
    },
    {
      folder: 'Genre-Projekte', group: 'build', title: 'Genre-Projekte', keyLabel: 'Genres',
      lesson: 'Trap, House und Lo-Fi Schritt für Schritt nachbauen.',
      track: 'Congas', trackDetail: 'Handtrommeln und Shaker, die gegen den geraden Beat laufen.',
    },
    {
      folder: 'Aufnahme', group: 'voice', title: 'Stimme aufnehmen', keyLabel: 'Aufnahme',
      lesson: 'Mikrofon einrichten, Pegel finden, mehrere Takes aufnehmen.',
      track: 'Chor', trackDetail: 'Ein langes „Aah“ aus dem Synthesizer, geformt wie eine Stimme.',
    },
    {
      folder: 'Gesang-bearbeiten', group: 'voice', title: 'Gesang bearbeiten', keyLabel: 'Gesang',
      lesson: 'Die besten Takes zusammenschneiden und in den Mix setzen.',
      track: 'Vocal Chops', trackDetail: 'Kurze Silben, im Rhythmus neu zusammengesetzt.',
    },
    {
      folder: 'Plugins', group: 'voice', title: 'Plugins', keyLabel: 'Plugins',
      lesson: 'Was die Effekte und Instrumente in FL Studio tun, nach Edition sortiert.',
      track: 'Arpeggio', trackDetail: 'Gezupfte Akkordtöne, die um den Kopf wandern.',
    },
    {
      folder: 'Mischen', group: 'finish', title: 'Mischen und Mastern', keyLabel: 'Mischen',
      lesson: 'Lautstärke, Platz im Stereobild, Frequenzen und die richtige Lautheit.',
      track: 'Der Mix', trackDetail: 'Keine neue Spur, sondern alles auf einmal: Hall, Echo, Stereobreite, Sidechain.',
    },
    {
      folder: 'Sampling', group: 'borrow', title: 'Sampling und Chopping', keyLabel: 'Sampling',
      lesson: 'Audio zerschneiden und wie ein Instrument neu spielen.',
      track: 'Alte Platte', trackDetail: 'Zerschnittene Bläser und das Knistern dazu.',
    },
    {
      folder: 'Remix', group: 'borrow', title: 'Remix', keyLabel: 'Remix',
      lesson: 'Stems, Tempo, Tonart und eine eigene Idee.',
      track: 'Melodie', trackDetail: 'Die Stimme obenauf, die den Song wiedererkennbar macht.',
    },
    {
      folder: 'Mashup', group: 'borrow', title: 'Mashups und Übergänge', keyLabel: 'Mashup',
      lesson: 'Zwei Songs verbinden, übereinander oder nacheinander.',
      track: 'Streicher', trackDetail: 'Eine zweite Linie über der ersten und ein Anlauf in die nächste Runde.',
    },
  ];

  const lookup = {
    group: 'lookup', title: 'Nachschlagen', keyLabel: 'Kürzel',
    lesson: 'Zwei Seiten für zwischendurch, unabhängig vom Lernpfad.',
    track: 'Glocke', trackDetail: 'Klingelt nur, wenn du die Taste drückst.',
    links: [
      { folder: 'Spickzettel', title: 'Spickzettel mit Tastenkürzeln' },
      { folder: 'Editionen', title: 'Editionen vergleichen' },
    ],
  };

  const guideUrl = (folder) => `../${folder}/index.html`;
  /** Startseite mit gewählter Taste, ohne Angabe die Taste zum Nachschlagen. */
  const startUrl = (folder = 'Nachschlagen') => `../Start/index.html#${folder}`;

  window.Studio = { groups, stations, keys: [...stations, lookup], guideUrl, startUrl };
})();
