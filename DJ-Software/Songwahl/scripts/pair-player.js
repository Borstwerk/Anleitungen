/*
 * Spielt einen Song oder zwei zugleich, auf gemeinsamem Taktanfang. Der zweite läuft ohne Bass und Bassdrum, wie in einem Übergang.
 * Tempo und Tonart werden nicht am fertigen Klang verändert, sondern neu berechnet. Das klingt sauberer als in einem DJ-Programm.
 */
(() => {
  'use strict';

  const { createLoopShelf } = window.Studio;

  const LEVEL = 0.52; // Platz für zwei Songs ohne Übersteuern
  const FADE = 0.04;
  const LEAD = 0.04; // Sekunden bis zum Einsatz
  const LOW_DRUMS = ['kick', 'congaLow'];

  function createPairPlayer() {
    const shelf = createLoopShelf();
    const variants = new Map();
    const voices = { a: null, b: null };
    let context = null;
    let startTime = 0;
    let ticket = 0;

    function wake() {
      context ??= new AudioContext();
      context.resume();
    }

    const labelOf = (side, { song, tempo, shift = 0 }) => [side, song.name, tempo, shift].join('/');

    /** Dieselben Noten in anderem Tempo und anderer Tonart, für den zweiten Song ohne tiefe Töne. */
    function variantOf(side, wanted) {
      const label = labelOf(side, wanted);
      if (!variants.has(label)) {
        const { song, tempo, shift = 0 } = wanted;
        const drums = Object.fromEntries(Object.entries(song.drums).filter(([drum]) => side === 'a' || !LOW_DRUMS.includes(drum)));
        variants.set(label, { ...song, tempo, root: song.root + shift, drums, bass: side === 'a' ? song.bass : [] });
      }
      return variants.get(label);
    }

    function fadeOut({ source, level }, time) {
      level.gain.setValueAtTime(LEVEL, time);
      level.gain.linearRampToValueAtTime(0, time + FADE);
      source.stop(time + FADE);
    }

    function startVoice(label, buffer, tempo, time) {
      const source = context.createBufferSource();
      const level = context.createGain();
      Object.assign(source, { buffer, loop: true });
      source.connect(level).connect(context.destination);
      level.gain.setValueAtTime(0, time);
      level.gain.linearRampToValueAtTime(LEVEL, time + FADE);
      source.start(time, (time - startTime) % buffer.duration);
      return { label, source, level, tempo };
    }

    /**
     * @param {{ a: Wanted | null, b: Wanted | null }} wanted je { song, tempo, shift }
     * @returns {Promise<boolean>} `false`, wenn inzwischen etwas anderes gewünscht wurde
     */
    async function play(wanted) {
      const mine = ++ticket;
      const sides = ['a', 'b'].filter((side) => wanted[side]);
      if (sides.length) wake();
      const buffers = Object.fromEntries(await Promise.all(sides.map(async (side) => [side, await shelf.getBuffer(context, variantOf(side, wanted[side]))])));
      if (mine !== ticket) return false;
      if (!context) return true;
      const time = context.currentTime + LEAD;
      // Wechselt der erste Song, beginnt der Takt neu. Sonst steigt der zweite an der passenden Stelle ein.
      const isFresh = !voices.a || !wanted.a || voices.a.label !== labelOf('a', wanted.a);
      if (isFresh) startTime = time;
      ['a', 'b'].forEach((side) => {
        const label = wanted[side] && labelOf(side, wanted[side]);
        if (voices[side]?.label === label && !isFresh) return;
        if (voices[side]) fadeOut(voices[side], time);
        voices[side] = label ? startVoice(label, buffers[side], wanted[side].tempo, time) : null;
      });
      return true;
    }

    /** Hörbarer Schlag eines Songs seit dem Taktanfang. */
    function beatOf(side) {
      const voice = voices[side];
      if (!voice) return 0;
      return Math.max(0, ((context.currentTime - (context.outputLatency ?? 0) - startTime) * voice.tempo) / 60);
    }

    return {
      play, beatOf,
      stop: () => play({ a: null, b: null }),
      isSounding: (side = 'a') => Boolean(voices[side]),
    };
  }

  window.Studio.createPairPlayer = createPairPlayer;
})();
