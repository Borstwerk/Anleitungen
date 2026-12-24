/*
 * Aufnehmen in den sechs Programmen, in der Reihenfolge von `djPrograms`.
 * `null` heißt: in den gelesenen Quellen nicht gefunden. Quellen stehen im README von „Erstes-Set“.
 */
(() => {
  'use strict';

  const names = [
    { label: 'Band ab', use: 'Startet und beendet die Aufnahme.', names: ['START/STOP RECORD, in den Einstellungen unter RECORD', 'Record in der Symbolleiste, dann Start New Audio Recording', 'Aufnahmefeld im globalen Bereich, dann der Aufnahmeknopf', 'REC, als Quelle MIX', 'AUDIO RECORDER, dann Record', 'Options › Record Mix oder Start Recording'] },
    { label: 'Pegel', use: 'Zeigt, wie laut es aufs Band geht. Rot heißt zu laut.', names: [null, null, 'Recording-Level-Regler', 'Anzeige im Recording-Feld', 'GAIN im AUDIO RECORDER', 'Pegelanzeigen im Mischpult'] },
    { label: 'Format', use: 'Verlustfreie Dateien sind groß, lassen sich aber besser nachbearbeiten.', names: ['MP3, OGG, FLAC oder WAV', 'AAC oder WAV', 'WAV', 'AIFF oder WAV', null, 'WAV, andere in den Einstellungen'] },
    { label: 'Fundort', use: 'Hier liegt die Aufnahme danach.', names: ['Ordner neben dem Dateinamen wählen', 'Recording-Fenster, Show in Finder', 'Recordings im Media Browser', null, 'Audio Recordings im Browser', 'Mixxx/Recordings im Musikordner'] },
    { label: 'Aus dem Stream', use: 'Songs von Streamingdiensten im Mitschnitt.', names: [null, 'Lässt sich nicht aufnehmen', 'Lässt sich nicht aufnehmen', null, 'Mit LINK-Songs keine Aufnahme', null] },
  ];

  /** Was im jeweiligen Programm anders ist, als man erwartet. */
  const remarks = {
    virtualdj: 'Voreingestellt ist MP3 mit 192 kbit/s. Wenn du die Aufnahme noch bearbeiten willst, stell vorher auf FLAC oder WAV um.',
    djay: 'WAV braucht laut Handbuch gut 10 MB je Minute, AAC etwa 1 MB. Eine halbe Stunde WAV sind also über 300 MB.',
    rekordbox: 'Die Aufnahme beginnt erst, wenn Ton ankommt, und endet nach 20 Sekunden Stille von selbst. Beides lässt sich umstellen. Je nach Abo oder Gerät geht Aufnehmen gar nicht.',
    serato: 'Trag einen Namen ein und speichere. Wer vorher noch einmal auf REC drückt, verliert die letzte Aufnahme.',
    traktor: 'CUT beginnt mitten im Set eine neue Datei, ohne dass etwas verloren geht. Leg den Ordner vorher in den Einstellungen unter Mix Recorder fest.',
    mixxx: 'Auf Wunsch schreibt Mixxx eine CUE-Datei mit. So weißt du später, welcher Song wann lief.',
  };

  Object.assign(window.Studio, { recordNames: names, recordRemarks: remarks });
})();
