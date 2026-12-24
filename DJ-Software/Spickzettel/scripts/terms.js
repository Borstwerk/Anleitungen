/*
 * Das Wörterbuch: alle Namenslisten der Stationen in einem Verzeichnis.
 * Die Listen selbst stehen in shared/scripts/names und in effect-list.js. Hier kommen nur Überschriften dazu, die ohne die Station verständlich sind.
 */
(() => {
  'use strict';

  const { Studio } = window;
  const { stations } = Studio.course;

  /** `skip`: steht unter einem anderen Thema genauer. `titles` und `uses`: Kursname → Klartext für Überschrift und Erklärung. */
  const sources = [
    { folder: 'Pult', title: 'Am Pult', entries: Studio.partNames, skip: ['Tempo', 'Sync', 'Vorhören'], titles: { Platte: 'Jogwheel', Klang: 'Klangregler', Lautstärke: 'Lautstärke eines Decks' } },
    { folder: 'Musik', title: 'Musik verwalten', entries: Studio.libraryNames, titles: { Hinzufügen: 'Musik hinzufügen', Liste: 'Playlist', Filterliste: 'Automatische Playlist', 'Halb, doppelt': 'Tempo halbieren, verdoppeln', Raster: 'Taktraster verschieben', Sichern: 'Sammlung sichern' } },
    { folder: 'Tempo', title: 'Tempo und Sync', entries: Studio.tempoNames, titles: { Regelweg: 'Regelweg des Tempos', 'Nur Tempo': 'Sync nur fürs Tempo', Taktgeber: 'Taktgeber für Sync', 'Abstand sehen': 'Abstand der Schläge sehen' } },
    { folder: 'Uebergang', title: 'Übergang', entries: Studio.transitionNames, titles: { Bass: 'Bass regeln', 'Wagen sehen': 'Songteile sehen', 'Wagen an Wagen': 'Songteile ausrichten', Kurve: 'Crossfader-Kurve', 'Von selbst': 'Automatisch mixen' } },
    {
      folder: 'Cues-Loops', title: 'Cues und Loops', entries: Studio.cueNames,
      titles: { Los: 'Startpunkt', Fahnen: 'Hot Cues', 'Fahne weg': 'Hot Cue löschen', Magnet: 'Am Schlag einrasten', 'Halb, doppelt': 'Loop halbieren, verdoppeln', Geist: 'Im Hintergrund weiterlaufen', 'Geist auf Zeit': 'Loop Roll', Weiterhüpfen: 'Im Song springen' },
      uses: {
        'Fahne weg': 'Löscht einen Hot Cue, den du nicht mehr brauchst.',
        Magnet: 'Lässt Hot Cues und Loops auf dem Schlag einrasten.',
        'Geist auf Zeit': 'Loop, solange du die Taste hältst. Der Song läuft im Hintergrund weiter.',
      },
    },
    { folder: 'Effekte', title: 'Effekte', entries: Studio.djEffects.map(({ label, sound, names }) => ({ label, use: sound, names })), titles: {} },
    { folder: 'Songwahl', title: 'Tonart', entries: Studio.keyNames, skip: ['Schreibweise'], titles: { 'Passende zeigen': 'Passende Tonarten zeigen', Vorschläge: 'Passende Songs vorschlagen', Halbton: 'Tonhöhe verschieben', Angleichen: 'Tonart angleichen', Zurück: 'Tonart zurücksetzen' } },
    { folder: 'Stems', title: 'Stems', entries: Studio.stemNames, titles: { 'Die Teile': 'Namen der Stems', 'Eins weg': 'Stem stumm schalten', 'Nur eins': 'Stem allein hören', Stufenlos: 'Stem leiser machen', 'Effekt auf eins': 'Effekt auf einen Stem', Vorbereiten: 'Stems vorbereiten' } },
    { folder: 'Erstes-Set', title: 'Aufnehmen', entries: Studio.recordNames, titles: { 'Band ab': 'Aufnahme starten', Pegel: 'Aufnahmepegel', Format: 'Dateiformat der Aufnahme', Fundort: 'Speicherort der Aufnahme', 'Aus dem Stream': 'Streaming aufnehmen' } },
  ];

  const topics = sources.map(({ folder, title }) => {
    const index = stations.findIndex((station) => station.folder === folder);
    return { folder, title, number: index + 1, color: stations[index].color };
  });

  /** @type {{ topic: object, title: string, courseName: string, use: string, names: (string | null)[] }[]} */
  const terms = sources.flatMap(({ entries, skip = [], titles, uses = {} }, index) => entries
    .filter(({ label }) => !skip.includes(label))
    .map(({ label, use, names }) => ({ topic: topics[index], title: titles[label] ?? label, courseName: label, use: uses[label] ?? use, names })));

  Object.assign(Studio, { termTopics: topics, terms });
})();
