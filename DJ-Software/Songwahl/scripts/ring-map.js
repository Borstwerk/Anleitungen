/* Aufteilung der Tonart-Uhr, gemeinsam für 3D und die flache Ansicht: Winkel, Ringe, Farben. Die 12 liegt hinten beziehungsweise oben. */
(() => {
  'use strict';

  const { keyClock, crateSongs: songs } = window.Studio;

  const RINGS = { A: { inner: 2.95, outer: 5.05 }, B: { inner: 5.15, outer: 7.25 } };
  const CENTER = 2.75; // Radius der Tanzfläche
  const HOUR = (Math.PI * 2) / keyClock.HOURS;
  const GAP = 0.05; // Abstand zwischen zwei Feldern
  const SHUFFLE = [5, 9, 0, 11, 3, 7, 2, 10, 6, 1, 4, 8]; // wer vor dem Aufstellen auf wessen Platz steht

  const codes = ['A', 'B'].flatMap((ring) => Array.from({ length: keyClock.HOURS }, (_, index) => `${index + 1}${ring}`));
  const angleOf = (code) => keyClock.parse(code).hour * HOUR;
  const colorOf = (code) => {
    const { hour, ring } = keyClock.parse(code);
    return `hsl(${(hour * 30 + 100) % 360}, ${ring === 'A' ? '42%, 52%' : '58%, 70%'})`;
  };

  /** Mitte eines Feldes, x nach rechts, z nach vorn. */
  function placeOf(code) {
    const { inner, outer } = RINGS[keyClock.parse(code).ring];
    const radius = (inner + outer) / 2;
    return { x: Math.sin(angleOf(code)) * radius, z: -Math.cos(angleOf(code)) * radius };
  }

  /** Platz eines Songs, bevor alle auf der Uhr stehen. */
  const mixedPlaceOf = (name) => placeOf(songs[SHUFFLE[songs.findIndex((song) => song.name === name)]].code);

  /** Ecken eines Feldes für einen Umriss: Winkel von der 12 aus im Uhrzeigersinn, Lücke zum Nachbarn schon abgezogen. */
  function sectorOf(code) {
    const { inner, outer } = RINGS[keyClock.parse(code).ring];
    const middle = angleOf(code);
    const edge = (radius) => HOUR / 2 - GAP / radius;
    return { inner, outer, innerFrom: middle - edge(inner), innerTo: middle + edge(inner), outerFrom: middle - edge(outer), outerTo: middle + edge(outer) };
  }

  window.Studio.ringMap = { RINGS, CENTER, codes, colorOf, placeOf, mixedPlaceOf, sectorOf };
})();
