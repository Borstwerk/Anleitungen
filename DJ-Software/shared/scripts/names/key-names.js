/*
 * Tonart-Funktionen und wie sie in den Programmen heißen, in der Reihenfolge von `djPrograms`.
 * `null` heißt: in den gelesenen Quellen nicht gefunden. Quellen stehen im README von „Songwahl“.
 */
(() => {
  'use strict';

  const names = [
    { label: 'Passende zeigen', use: 'Markiert in der Songliste, was zum laufenden Song passt.', names: ['Häkchen neben der Tonart, Feld Key Difference', 'Color Highlight Keys', 'Traffic Light', null, 'Farbe in der Spalte Key, sobald Key Lock am Master-Deck an ist', 'Suche nach ~key:c#m'] },
    { label: 'Vorschläge', use: 'Schlägt Songs vor, die zu diesem hier passen.', names: [null, 'Match, nach BPM und Tonart', 'Related Tracks', null, null, null] },
    { label: 'Schreibweise', use: 'Zahlen statt Notennamen, damit du die Uhr siehst.', names: ['keyDisplay: Harmonic', 'Format: Numerical Key', 'Key display format', null, null, 'Key Detection in den Preferences'] },
    { label: 'Halbton', use: 'Macht einen Song höher oder tiefer, ohne das Tempo zu ändern.', names: ['Menü Key Match', 'Pfeile neben KEY', 'Semitone Up und Down', 'Key Shift, mit Pitch ’n Time DJ', 'Semitone Up und Down neben Key Lock', '+ und − unter der Tonart'] },
    { label: 'Angleichen', use: 'Sucht selbst die kleinste Verschiebung, die passt.', names: ['Automatic Key Match', 'KEY', 'KEY SYNC', 'Key Sync, mit Pitch ’n Time DJ', null, 'MATCH'] },
    { label: 'Zurück', use: 'Bringt den Song in seine eigene Tonart zurück.', names: [null, null, 'KEY RESET', null, 'Key Lock aus und wieder an', 'Rechtsklick auf MATCH'] },
  ];

  /** Was im jeweiligen Programm anders ist, als man erwartet. */
  const remarks = {
    virtualdj: 'Ein helles Häkchen heißt genau gleich, ein dunkles einen Halbton daneben. Automatic Key Match verschiebt höchstens einen Halbton und lässt alles andere in Ruhe.',
    djay: 'KEY kann zweierlei tun: Mit „Exact“ übernimmt es genau die andere Tonart, mit „Closest“ eine passende in der Nähe. Das stellst du unter Settings › Library ein.',
    rekordbox: 'Schaltest du KEY SYNC wieder aus, bleibt der Song verschoben. Erst KEY RESET bringt ihn zurück.',
    serato: 'Key Shift und Key Sync gehören zur Erweiterung Pitch ’n Time DJ. Die Tonart anzeigen kann Serato auch ohne sie.',
    traktor: 'Traktor zählt anders: Open Key beginnt an einer anderen Stelle und schreibt m und d. Aus 8A wird 1m, aus 8B wird 1d. Die Regeln bleiben dieselben.',
    mixxx: 'Mit einer Tilde vor key findet die Suche auch die verwandten Tonarten, nicht nur die genannte.',
  };

  Object.assign(window.Studio, { keyNames: names, keyRemarks: remarks });
})();
