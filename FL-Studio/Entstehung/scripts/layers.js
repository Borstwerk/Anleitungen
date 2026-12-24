/* Die sechs Schichten der Maschine, von oben nach unten. Jede steht für einen Teil der Entstehung. */
(() => {
  'use strict';

  const layers = [
    {
      id: 'ideas', part: 'Tasten', name: 'Die Ideen', color: '#ee6a34',
      text: 'Hinter jeder Taste steckt eine Anleitung, und jede hat ihr eigenes Bild: Mischen ist eine Theaterbühne, Sampling eine Bäckerei.',
      link: { href: '#bilder', title: 'Alle Bilder ansehen' },
    },
    {
      id: 'design', part: 'Deckel', name: 'Die Gestaltung', color: '#e9ab22',
      text: 'Zwei Schriften, wenige Farben und auf jeder Seite nur ein auffälliges Ding. Alles andere darf ruhig sein.',
      link: { href: '#bilder', title: 'Was daraus wurde' },
    },
    {
      id: 'code', part: 'Platine', name: 'Der Code', color: '#a9d6bf',
      text: 'Jeder Chip ist eine Datei, die sich mehrere Seiten teilen, und so groß wie ihr Code. Klänge und Modelle liegen nirgends fertig herum, der Browser berechnet sie.',
      link: { href: '#wert', title: 'Code zum Anfassen' },
    },
    {
      id: 'human', part: 'Batterie', name: 'Die Vision', color: '#f3bd2e',
      text: 'Hier beginnt das Projekt. Ich bin Rainer und entscheide, was der Kurs können soll. Ich prüfe die Ergebnisse und lege fest, wie es weitergeht. Nimm die Batterie heraus und hör, was passiert.',
      link: { href: '#rollen', title: 'Wie dieser Kurs entstanden ist' },
    },
    {
      id: 'rules', part: 'Bodenplatte', name: 'Die Regeln', color: '#8fbcd6',
      text: 'Auf dem Boden stehen vier Regeln, die für jede Seite gelten. Die KI liest sie vor jeder Arbeit.',
      link: { href: '#nachmachen', title: 'Zum Nachmachen' },
    },
    {
      id: 'checks', part: 'Prüfzettel', name: 'Die Prüfung', color: '#f0e2c4',
      text: 'Ganz unten liegt der Zettel mit den Häkchen. Auch was niemand geprüft hat, steht darauf.',
      link: { href: '#geprueft', title: 'Geprüft und offen' },
    },
  ];

  /** Aufschrift der Bodenplatte, gekürzt aus AGENTS.md. */
  const rules = ['Fakten nur mit Quelle.', 'Ungeprüftes steht dabei.', 'Läuft per Doppelklick, ohne Internet.', 'Gemeinsamer Code steht nur einmal da.'];

  /** Aufschrift des Prüfzettels. */
  const checks = [
    { text: 'Startet ohne Fehler', isDone: true },
    { text: 'Mehrere Bildschirmbreiten', isDone: true },
    { text: 'Pegel gemessen', isDone: true },
    { text: 'Alles angehört', isDone: false },
    { text: 'Echte Handys', isDone: false },
  ];

  const layerIndex = (id) => layers.findIndex((layer) => layer.id === id);

  Object.assign(window.Studio, { layers, layerIndex, layerPrints: { rules, checks } });
})();
