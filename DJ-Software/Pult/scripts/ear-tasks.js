/* Aufgaben für den Hörtest: Welcher Regler steht falsch? */
(() => {
  'use strict';

  window.Studio.earTasks = [
    { name: 'low', label: 'Tiefen raus', control: 'low', value: -1, reason: 'Bassdrum und Bass fehlen, der Rest ist klar.' },
    { name: 'mid', label: 'Mitten raus', control: 'mid', value: -1, reason: 'Der Song klingt hohl. Bass und Becken sind da, dazwischen fehlt es.' },
    { name: 'high', label: 'Höhen raus', control: 'high', value: -1, reason: 'Hi-Hat und Becken sind fast weg, die Melodie bleibt gut hörbar.' },
    { name: 'dull', label: 'Filter links', control: 'filter', value: -0.72, reason: 'Alles klingt wie aus dem Nebenraum. Mit den Höhen verschwinden auch die Mitten.' },
    { name: 'thin', label: 'Filter rechts', control: 'filter', value: 0.8, reason: 'Alles klingt wie aus einem kleinen Radio. Mit den Tiefen verschwinden auch die Mitten.' },
  ];
})();
