/* Wie ein Song in diesem Set gebaut ist und was beim Wechseln gilt. Alle Längen in Schlägen. */
(() => {
  'use strict';

  const { crateSongs } = window.Studio;

  const PHRASE = 8; // Ein Wechsel wartet immer auf die nächste volle Acht.
  const SYNC_RANGE = 0.08; // so weit lässt sich ein Tempo angleichen
  /** Intro und Outro bestehen nur aus dem Beat, `loop` ist die Fassung der Schleife. */
  const SECTIONS = [
    { name: 'intro', from: 0, to: 16, loop: 'beat' },
    { name: 'body', from: 16, to: 48, loop: 'full' },
    { name: 'outro', from: 48, to: 64, loop: 'beat' },
  ];
  const [, BODY, OUTRO] = SECTIONS;

  /** `entry`: An dieser Stelle steigt der nächste Song ein. */
  const CHANGES = {
    blend: { label: 'Überblenden', entry: 0 },
    echo: { label: 'Echo', entry: BODY.from },
    cut: { label: 'Schnitt', entry: BODY.from },
  };

  const FIRST_SET = ['nachtbus', 'morgenlicht', 'rolltreppe', 'discokugel'];

  const songOf = (name) => crateSongs.find((song) => song.name === name);
  const canSync = (tempo, song) => Math.abs(tempo / song.tempo - 1) <= SYNC_RANGE;

  window.Studio.songForm = {
    PHRASE, SECTIONS, CHANGES, FIRST_SET, OUTRO: OUTRO.from, END: OUTRO.to, songOf, canSync,
    /** Tempo, in dem der nächste Song läuft: angeglichen, wenn beide Songs zusammen laufen sollen und es passt. */
    tempoFor: (type, tempo, song) => (type === 'blend' && canSync(tempo, song) ? tempo : song.tempo),
    sectionAt: (beat) => SECTIONS.find(({ to }) => beat < to) ?? OUTRO,
  };
})();
