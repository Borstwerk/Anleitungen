/* Vorrat an Schleifen für das Set: jeder Song als ganzer und nur als Beat, in jedem Tempo, das gebraucht wird. */
(() => {
  'use strict';

  const { createLoopShelf, LOOP } = window.Studio;

  function createLoopStore() {
    const shelves = { full: createLoopShelf(), beat: createLoopShelf({ isBeatOnly: true }) };
    const entries = new Map(); // je Song und Tempo { promise, loops }

    async function render(song, tempo) {
      const variant = { ...song, tempo };
      const pairs = await Promise.all(Object.entries(shelves).map(async ([name, shelf]) => {
        const channels = await shelf.get(variant);
        const buffer = new AudioBuffer({ numberOfChannels: channels.length, length: channels[0].length, sampleRate: LOOP.rate });
        channels.forEach((samples, side) => buffer.copyToChannel(samples, side));
        return [name, buffer];
      }));
      return Object.fromEntries(pairs);
    }

    function entryOf(song, tempo) {
      const label = `${song.name}/${tempo}`;
      if (!entries.has(label)) {
        const entry = { loops: null, promise: render(song, tempo) };
        entry.promise.then((loops) => { entry.loops = loops; });
        entries.set(label, entry);
      }
      return entries.get(label);
    }

    return {
      /** @returns {Promise<{ full: AudioBuffer, beat: AudioBuffer }>} */
      get: (song, tempo = song.tempo) => entryOf(song, tempo).promise,
      /** Dasselbe sofort, oder `null`, solange noch gerechnet wird. */
      peek: (song, tempo = song.tempo) => entryOf(song, tempo).loops,
    };
  }

  window.Studio.createLoopStore = createLoopStore;
})();
