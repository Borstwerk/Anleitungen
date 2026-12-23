/* Die Haltestellen der Waschanlage in der Reihenfolge der Gesangskette. Position n heißt: die ersten n Effekte sind an. */
(() => {
  'use strict';

  window.Studio.washSteps = [
    {
      name: 'raw', label: 'Roh', color: '#8d7384', title: 'Direkt aus der Aufnahme',
      text: 'Unten dumpf, das S sticht, mal laut und mal leise. Alles normal.',
    },
    {
      name: 'highpass', label: 'Hochpass', color: '#ee6a34', title: 'Hochpass: Brummen weg',
      text: 'Unter der tiefsten Stimme liegen nur Brummen und Tritte. Der Schaber nimmt sie ab.',
    },
    {
      name: 'eq', label: 'EQ', color: '#f0e2c4', title: 'EQ: Mulm raus, Klarheit rein',
      text: 'Eine Bürste senkt die dumpfe Mitte bei 300 Hz, zwei heben Verständlichkeit und Luft.',
    },
    {
      name: 'deesser', label: 'De-Esser', color: '#a9d6bf', title: 'De-Esser: S-Laute stutzen',
      text: 'Die Schere schnappt nur bei scharfen S zu. Der Rest bleibt, wie er ist.',
    },
    {
      name: 'compressor', label: 'Kompressor', color: '#8fbcd6', title: 'Kompressor: gleichmäßig laut',
      text: 'Die Presse drückt laute Silben herunter, danach wird alles etwas lauter. Leise Silben gehen nicht mehr unter.',
    },
    {
      name: 'reverb', label: 'Hall', color: '#b39ad3', title: 'Hall: ein Raum darum',
      text: 'Schaum um die trockene Stimme. Er kommt über einen Send dazu, die Stimme selbst bleibt klar.',
    },
    {
      name: 'delay', label: 'Delay', color: '#efa3a6', title: 'Delay: Wiederholung im Takt',
      text: 'Zwei kleinere Gebisse singen nach, einen Schlag später und jedes Mal leiser.',
    },
  ];
})();
