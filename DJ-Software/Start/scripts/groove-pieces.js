/*
 * Was auf der Kursplatte zu hören ist: je Station ein Stück von 32 Schlägen, das vorführt, worum es dort geht.
 * `curves` bewegt Regler (siehe control-curve.js), `cues` sind Handgriffe: [Schlag, was am Pult passiert].
 * Eine Station ohne Stück klänge wie eine leere Rille.
 */
(() => {
  'use strict';

  const PIECE_BEATS = 32;

  const groovePieces = {
    Pult: {
      hears: 'Ein Song, zwei Regler: Erst verschwindet der Bass, dann schließt sich das Filter.',
      curves: { 'a.low': [[7.9, 0], [8, -1], [15.9, -1], [16, 0]], 'a.filter': [[16, 0], [24, -0.8], [28, -0.8], [32, 0]] },
      cues: [[0, (desk) => desk.start('a', 64)]],
    },
    Musik: {
      hears: 'Reinhören wie in der Plattenkiste: zwei Songs, vier Stellen, je zwei Takte.',
      cues: [
        [0, (desk) => desk.start('a', 64)], [8, (desk) => desk.swap('a', 'b', 64)],
        [16, (desk) => desk.swap('b', 'a', 32)], [24, (desk) => desk.swap('a', 'b', 32)],
      ],
    },
    Tempo: {
      hears: 'Song B ist zu schnell und läuft davon. Nach vier Takten rasten beide ein.',
      curves: { 'b.low': [[0, -1]] },
      cues: [[0, (desk) => { desk.start('a', 64); desk.startLoose('b', 32); }], [16, (desk) => desk.lock('b')]],
    },
    Uebergang: {
      hears: 'B schleicht sich ohne Bass dazu. In der Mitte wechselt der Bass, dann geht A.',
      curves: { 'b.fader': [[0, 0], [8, 1]], 'b.low': [[15.9, -1], [16, 0]], 'a.low': [[15.9, 0], [16, -1]], 'a.fader': [[18, 1], [30, 0]] },
      cues: [[0, (desk) => { desk.start('a', 80); desk.start('b', 16); }]],
    },
    'Cues-Loops': {
      hears: 'Ein Loop wird kürzer und kürzer, dann springt der Song zurück zu seiner Fahne.',
      cues: [
        [0, (desk) => desk.start('a', 64)], [8, (desk) => desk.loop('a', 4)], [16, (desk) => desk.loop('a', 2)],
        [20, (desk) => desk.loop('a', 1)], [22, (desk) => desk.loop('a', 0.5)], [24, (desk) => desk.start('a', 64)],
      ],
    },
    Effekte: {
      hears: 'Echo, Gate und Roll nacheinander. Am Ende reißt die Platte zurück.',
      cues: [
        [0, (desk) => desk.start('a', 64)],
        [6, (desk) => desk.effect('a', 'echo', true)], [12, (desk) => desk.effect('a', 'echo', false)],
        [16, (desk) => desk.effect('a', 'gate', true)], [22, (desk) => desk.effect('a', 'gate', false)],
        [24, (desk) => desk.roll('a', 0.5)], [28, (desk) => desk.roll('a', 0.25)], [30, (desk) => desk.press('a', 'backspin')],
      ],
    },
    Songwahl: {
      hears: 'A in 8A, B in 9A: Nachbarn auf der Tonart-Uhr. Beide spielen ihren Höhepunkt zugleich, und es passt.',
      curves: { 'b.low': [[0, -1]], 'b.fader': [[8, 0.4], [12, 1]], 'a.fader': [[24, 1], [32, 0.2]] },
      cues: [[0, (desk) => desk.start('a', 64)], [8, (desk) => desk.start('b', 64)]],
    },
    Stems: {
      hears: 'Erst verliert der Song seinen Kopf, dann singt der Kopf auf einem fremden Körper weiter.',
      cues: [[0, (desk) => desk.start('a', 0)]], // vorgemischt, siehe stem-piece.js
    },
    'Erstes-Set': {
      hears: 'Ein ganzes Set im Zeitraffer: anfangen, wechseln, ein Echo, zurückwechseln und ausrollen lassen.',
      curves: {
        'b.fader': [[0, 0], [4, 0], [7, 1]], 'b.low': [[7.9, -1], [8, 0]],
        'a.low': [[7.9, 0], [8, -1], [19.9, -1], [20, 0]], 'a.fader': [[8, 1], [12, 0], [19.9, 0], [20, 1]],
      },
      cues: [
        [0, (desk) => desk.start('a', 64)], [4, (desk) => desk.start('b', 64)],
        [17, (desk) => desk.effect('b', 'echo', true)], [20, (desk) => desk.swap('b', 'a', 64)],
        [28, (desk) => desk.press('a', 'brake')],
      ],
    },
  };

  Object.assign(window.Studio, { groovePieces, PIECE_BEATS });
})();
