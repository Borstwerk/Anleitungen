/*
 * Vier Handgriffe mit Stems, zum Vorspielen. `changes`: [Schlag, was ab dann auf dem Turm steckt].
 * Jeder dauert sechzehn Takte und wechselt nur auf der Eins.
 */
(() => {
  'use strict';

  const { partsOf } = window.Studio.stemParts;

  const RECIPE_BEATS = 64;
  const BODY = ['drums', 'bass', 'music'];

  const recipes = [
    {
      name: 'refrain', label: 'Der Saal singt',
      story: 'Kennt der Saal den Refrain, nimm die Stimme für vier Takte weg. Den Rest übernehmen die Leute.',
      changes: [[0, partsOf('a')], [32, partsOf('a', ...BODY)], [48, partsOf('a')]],
    },
    {
      name: 'bruecke', label: 'Trommelbrücke',
      story: 'Von A bleibt nur das Schlagzeug. Darauf baut sich B auf, und zwei Tonarten treffen sich nie.',
      changes: [[0, partsOf('a')], [16, partsOf('a', 'drums', 'bass')], [24, partsOf('a', 'drums')], [32, [...partsOf('a', 'drums'), ...partsOf('b', 'music')]], [40, partsOf('b', ...BODY)], [48, partsOf('b')]],
    },
    {
      name: 'mashup', label: 'Fremder Kopf',
      story: 'Die Stimme von A singt acht Takte über B weiter. Erst dann bekommt B seinen eigenen Kopf.',
      changes: [[0, partsOf('a')], [16, [...partsOf('b', ...BODY), ...partsOf('a', 'vocals')]], [48, partsOf('b')]],
    },
    {
      name: 'stueckweise', label: 'Stück für Stück',
      story: 'Erst wechselt das Schlagzeug, dann Bass und Musik, zuletzt die Stimme. Kaum jemand merkt, wann es passiert.',
      changes: [
        [0, partsOf('a')], [16, [...partsOf('b', 'drums'), ...partsOf('a', 'bass', 'music', 'vocals')]],
        [32, [...partsOf('b', ...BODY), ...partsOf('a', 'vocals')]], [48, partsOf('b')],
      ],
    },
  ];

  Object.assign(window.Studio, { recipes, RECIPE_BEATS });
})();
