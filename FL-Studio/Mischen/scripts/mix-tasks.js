/* Sechs Aufgaben, die sich selbst prüfen. */
(() => {
  'use strict';

  const { isAudible } = window.Studio;
  const CENTER = 10; // so weit darf der Regler von der Mitte abweichen
  const SIDE = 20; // ab hier steht eine Spur hörbar an der Seite
  const LOUDNESS = { min: -16, max: -10 };

  /** `isDone` bekommt die Mischung und ihre Messwerte { peak, loudness }. */
  const mixTasks = [
    {
      text: 'Die Stimme ist mindestens 4 dB lauter gestellt als die Akkorde.',
      isDone: (mix) => isAudible(mix, 'lead') && mix.lead.level - mix.pad.level >= 4,
    },
    { text: 'Hats, Akkorde und Stimme haben einen Low-Cut.', isDone: ({ hat, pad, lead }) => hat.hasLowCut && pad.hasLowCut && lead.hasLowCut },
    {
      text: 'Kick und Bass stehen in der Mitte, Hats oder Akkorde an der Seite.',
      isDone: ({ kick, bass, hat, pad }) => [kick, bass].every(({ pan }) => Math.abs(pan) < CENTER) && [hat, pad].some(({ pan }) => Math.abs(pan) >= SIDE),
    },
    {
      text: 'Stimme oder Akkorde haben Hall, Kick und Bass bleiben trocken.',
      isDone: ({ kick, bass, pad, lead }) => lead.send + pad.send > 0 && kick.send + bass.send === 0,
    },
    { text: 'Der Master übersteuert nicht mehr.', isDone: (mix, { peak }) => peak < 0 },
    {
      text: `Limiter an, Lautheit zwischen ${LOUDNESS.min} und ${LOUDNESS.max} LUFS.`.replaceAll('-', '−'),
      isDone: ({ master }, { peak, loudness }) => master.isLimited && peak < 0 && loudness >= LOUDNESS.min && loudness <= LOUDNESS.max,
    },
  ];

  window.Studio.mixTasks = mixTasks;
})();
