/*
 * Funktionen der Musikverwaltung und ihre Namen in den Programmen, in der Reihenfolge von `djPrograms`.
 * `null` heißt: in den gelesenen Quellen nicht gefunden. Quellen stehen im README von „Musik“.
 */
(() => {
  'use strict';

  const names = [
    { label: 'Hinzufügen', use: 'Einen Ordner mit Musik ins Programm holen.', names: ['Batch Add to Search DB', 'Ordner in die Titelliste ziehen', 'File > Import > Import Folder', 'Files-Panel', 'Import Music Folders', 'Add to Library'] },
    { label: 'Analyse', use: 'Tempo, Tonart und Raster bestimmen.', names: ['Batch Analyze for BPM etc', 'Analyze', 'Analyze Track', 'Analyze Files', 'Analyze (Async)', 'Analyze'] },
    { label: 'Liste', use: 'Songs für einen Anlass sammeln, ohne Dateien zu verschieben.', names: ['Add List', 'Playlist', 'Create New Playlist', 'Add Crate', 'Create Playlist', 'Create New Playlist oder Create New Crate'] },
    { label: 'Filterliste', use: 'Füllt sich nach Regeln von selbst, etwa „alles unter 100 BPM“.', names: ['Add Filter', 'Smart Playlist', 'Create New Intelligent Playlist', 'Add Smart Crate', 'Create Smartlist', null] },
    { label: 'Halb, doppelt', use: 'Ein falsch gemessenes Tempo berichtigen.', names: ['/2 und x2 im BPM Editor', '/2 und ×2 unter Edit BPM', 'Zwei Tasten im GRID panel', 'x2 und ½ im Grid Edit mode', null, 'Change BPM, 50 % oder 200 %'] },
    { label: 'Raster', use: 'Die Striche auf die Schläge schieben.', names: ['Beatgrid anchor im BPM Editor', 'Grid im Beatgrid editor', 'GRID panel', 'Grid Edit mode', 'Move Grid Marker auf der Seite GRID', 'Beat-grid Adjust'] },
    { label: 'Tonart-Anzeige', use: 'Umschalten zwischen Notennamen und Zahlen wie 8A.', names: ['keyDisplay in den Optionen', 'Settings > Library > Key > Format', 'Key display format', 'Setup > Library + Display', 'Preferences > Analyze Options > Displayed in Traktor', 'Preferences > Key Detection > Key Notation'] },
    { label: 'Sichern', use: 'Listen, Raster und Markierungen retten, falls der Rechner ausfällt.', names: ['automaticDatabaseBackupPeriod in den Optionen', null, 'File > Library > Backup Library', 'Ordner _Serato_ kopieren', 'Save Collection', 'Datei mixxxdb.sqlite kopieren'] },
  ];

  /** Was im jeweiligen Programm anders ist, als man erwartet. */
  const remarks = {
    virtualdj: 'Hinzufügen und Analysieren sind zwei getrennte Schritte. Ein Song in der Datenbank hat also noch kein gemessenes Tempo.',
    djay: 'Ein Song wird von selbst analysiert, sobald er zum ersten Mal auf ein Deck kommt. Mit „Analyze“ erledigst du das vorher für die ganze Liste.',
    rekordbox: 'Ist „Auto Analysis“ in den Einstellungen an, startet die Analyse gleich nach dem Hinzufügen. Die Listen gelten auch für USB-Sticks, mit denen du an fremden Pulten spielst.',
    serato: 'Der Knopf „Analyze Files“ sitzt über der Songliste. Bis Version 3.3.5 erscheint er nur, wenn kein DJ-Gerät angeschlossen ist. Für die Tonart muss „Set Key“ angehakt sein.',
    traktor: 'Unter Preferences, File Management kannst du neue Songs gleich beim Import analysieren lassen. Beim Beenden legt Traktor selbst eine Sicherung an, wenn sich etwas geändert hat.',
    mixxx: 'Das Suchfeld versteht auch Tempo: „bpm:125“ zeigt Songs mit 125, dazu solche mit halbem und doppeltem Tempo.',
  };

  Object.assign(window.Studio, { libraryNames: names, libraryRemarks: remarks });
})();
