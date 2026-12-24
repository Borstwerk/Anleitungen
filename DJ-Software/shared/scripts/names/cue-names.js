/*
 * Cues und Loops und wie sie in den Programmen heißen, in der Reihenfolge von `djPrograms`.
 * `null` heißt: in den gelesenen Quellen nicht gefunden. Quellen stehen im README von „Cues-Loops“.
 */
(() => {
  'use strict';

  const names = [
    { label: 'Los', use: 'Der Startplatz, zu dem du jederzeit zurückkehrst.', names: ['CUE', 'CUE', 'CUE', 'Temp Cue', 'CUE', 'Cue'] },
    { label: 'Fahnen', use: 'Stellen im Song, die du mit einem Druck anspringst.', names: ['Hot Cues', 'Cue Points, bis zu 16', 'HOT CUE, A bis H', 'Cue Points, acht je Deck', 'Hotcue 1 bis 8', 'Hotcues, bis zu 36'] },
    { label: 'Fahne weg', use: 'Löscht eine Fahne, die du nicht mehr brauchst.', names: ['Rechtsklick auf das Pad', 'Bleistift, dann X auf dem Pad', '× auf dem Pad', null, 'Delete Cue Point auf der Seite CUE', 'Rechtsklick auf die Taste'] },
    { label: 'Magnet', use: 'Lässt Fahnen und Loops auf dem Schlag einrasten.', names: ['Smart Cue und Quantize Loop', 'Quantize Cues, für Loops der Knopf Q', 'Q', 'Quantize', 'SNAP zum Setzen, QUANT zum Springen', 'Quantize Mode'] },
    { label: 'Loop', use: 'Wiederholt ab hier eine feste Zahl von Schlägen.', names: ['Die Zahl im Loop-Feld', 'LOOP, die Zahl zwischen den Pfeilen', 'Auto Beat Loop', 'Auto Loop', 'Loop Size control', 'Beatloop'] },
    { label: 'Halb, doppelt', use: 'Macht den laufenden Loop kürzer oder länger.', names: ['Pfeile neben der Zahl', 'Pfeile neben der Zahl', '< und >', 'Parameter-Tasten am Controller', 'Pfeile blättern durch die Größen', 'Halve loop und Double loop'] },
    { label: 'Geist', use: 'Der Song läuft im Hintergrund weiter, während du spielst.', names: ['SLIP', 'Slip Mode im Menü des Decks', 'SLIP', 'Slip Mode', 'Flux Mode', 'Slip Mode'] },
    { label: 'Geist auf Zeit', use: 'Loop mit Geist, solange du die Taste hältst.', names: ['Loop Roll', 'Roll im Loop-Werkzeug', null, 'Loop Roll', null, 'Rechtsklick auf Beatloop'] },
    { label: 'Weiterhüpfen', use: 'Springt eine feste Zahl von Schlägen vor oder zurück.', names: ['Beat Jump', 'Beat Jump', 'BEAT JUMP', 'Beat Jump', 'BeatJump auf der Seite MOVE', 'Beatjump'] },
  ];

  /** Was im jeweiligen Programm anders ist, als man erwartet. */
  const remarks = {
    virtualdj: 'Setzt du einen Hot Cue, während ein Loop läuft, speichert das Pad gleich den ganzen Loop.',
    djay: 'Magic Cue Points steckt die Fahnen von selbst, dafür brauchst du PRO. Steht der Song, spielt ein Pad nur, solange du es hältst.',
    rekordbox: 'Klickst du ein leeres Pad an, während ein Loop läuft, merkt es sich den Loop und wird orange.',
    serato: 'Beat Jump ist zuerst versteckt. In den DJ Preferences gibt es dafür „Show Beat Jump Controls“.',
    traktor: 'Im Laufen springt ein Hotcue und spielt weiter. Im Stand spielt er nur, solange du ihn hältst.',
    mixxx: 'Quantize ist am Anfang ausgeschaltet. Schalte es ein, bevor du Fahnen und Loops setzt.',
  };

  Object.assign(window.Studio, { cueNames: names, cueRemarks: remarks });
})();
