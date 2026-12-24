/* Aufgaben für den Hörtest: Welches Teil fehlt im Song? */
(() => {
  'use strict';

  window.Studio.missingTasks = [
    { name: 'vocals', label: 'Gesang', reason: 'Ohne die Stimme erzählt niemand mehr etwas, der Rest läuft unverändert.' },
    { name: 'music', label: 'Musik', reason: 'Die Akkorde fehlen. Stimme und Bass stehen plötzlich im leeren Raum.' },
    { name: 'bass', label: 'Bass', reason: 'Die Bassdrum drückt noch, aber dazwischen fehlt das Brummen.' },
    { name: 'drums', label: 'Schlagzeug', reason: 'Alles schwebt, weil niemand mehr den Takt klopft.' },
  ];
})();
