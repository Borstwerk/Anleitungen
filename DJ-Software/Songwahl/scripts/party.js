/*
 * Zustand der Party: wer auf der Tanzfläche steht, um wie viele Halbtöne der zweite Song verschoben ist, wer in der Polonaise läuft.
 * `a` läuft, `b` kommt dazu. Bei `isEqualTempo` laufen alle gleich schnell, damit nur die Tonart zählt.
 */
(() => {
  'use strict';

  const { crateSongs: songs, keyClock } = window.Studio;

  const EQUAL_TEMPO = 120;
  const CHAIN_LENGTH = 5;
  const MOST_SHIFT = 2; // Halbtöne
  const songOf = (name) => songs.find((song) => song.name === name);

  function createParty(onChange) {
    const state = {
      isArranged: false, // stehen alle an ihrem Platz auf der Uhr?
      hasLights: false, // leuchten die passenden Plätze?
      isEqualTempo: true,
      isChaining: false,
      a: null, b: null, shift: 0,
      chain: [],
      refused: null, // { name, reason, at } wer zuletzt nicht mitlaufen durfte
    };

    /** Stellt her, was ein Schritt voraussetzt. */
    function setUp(setup) {
      Object.assign(state, {
        isArranged: true, hasLights: true, isEqualTempo: true, isChaining: false, a: null, b: null, shift: 0, chain: [], refused: null, ...setup,
      });
      onChange();
    }

    const codeOf = (name) => keyClock.shiftCode(songOf(name).code, name === state.b ? state.shift : 0);

    /** Wer steht, der geht. Wer fehlt, kommt dazu. */
    function choose(name) {
      if (state.isChaining) joinChain(name);
      else {
        if (name === state.a) Object.assign(state, { a: state.b, b: null });
        else if (name === state.b) state.b = null;
        else if (state.a) state.b = name;
        else state.a = name;
        state.shift = 0;
      }
      onChange();
    }

    function shiftBy(semitones) {
      if (!state.b || Math.abs(state.shift + semitones) > MOST_SHIFT) return false;
      state.shift += semitones;
      onChange();
      return true;
    }

    function clear() {
      Object.assign(state, { a: null, b: null, shift: 0, chain: [], refused: null });
      onChange();
    }

    /** Wie das Paar zusammenpasst, oder `null`, solange jemand fehlt. */
    function pair() {
      if (!state.a || !state.b) return null;
      const [a, b] = [songOf(state.a), songOf(state.b)];
      const tempo = state.isEqualTempo ? { target: EQUAL_TEMPO, change: 0, factor: 1, isFitting: true } : keyClock.fitTempo(a.tempo, b.tempo);
      const key = keyClock.relate(a.code, codeOf(b.name));
      return { a, b, key, isKeyFitting: keyClock.isMatch(a.code, codeOf(b.name)), tempo };
    }

    /* ---------- Polonaise ---------- */

    /** Warum ein Song sich nicht anhängen darf, oder `null`. */
    function findObjection(song) {
      const last = songOf(state.chain.at(-1));
      if (!last) return null;
      if (song.tempo <= last.tempo) return `„${song.title}“ ist langsamer als „${last.title}“. Es soll schneller werden.`;
      if (!keyClock.isMatch(last.code, song.code)) return `${song.code} und ${last.code} liegen auf der Uhr zu weit auseinander.`;
      return null;
    }

    function joinChain(name) {
      state.refused = null;
      if (state.chain.at(-1) === name) { state.chain = state.chain.slice(0, -1); return; }
      if (state.chain.includes(name) || state.chain.length === CHAIN_LENGTH) return;
      const reason = findObjection(songOf(name));
      if (reason) state.refused = { name, reason, at: performance.now() };
      else state.chain = [...state.chain, name];
    }

    function undoChain() {
      Object.assign(state, { chain: state.chain.slice(0, -1), refused: null });
      onChange();
    }

    /** Ob nach dem letzten Song in der Polonaise überhaupt noch einer passt. */
    const isStuck = () => state.chain.length > 0 && state.chain.length < CHAIN_LENGTH
      && !songs.some((song) => !state.chain.includes(song.name) && !findObjection(song));

    /** Was zu hören ist: höchstens zwei Songs mit Tempo und Verschiebung. */
    function playing() {
      if (state.isChaining) {
        const last = songOf(state.chain.at(-1));
        return { a: last ? { song: last, tempo: last.tempo } : null, b: null };
      }
      if (!state.a) return { a: null, b: null };
      const song = songOf(state.a);
      const together = pair();
      const second = together && { song: together.b, tempo: together.tempo.isFitting ? together.tempo.target : together.b.tempo, shift: state.shift };
      return { a: { song, tempo: state.isEqualTempo ? EQUAL_TEMPO : song.tempo }, b: second };
    }

    return {
      state, songs, songOf, codeOf, setUp, choose, shiftBy, clear, pair, undoChain, isStuck, playing,
      arrange() { state.isArranged = true; onChange(); },
      setChaining(isOn) { clear(); state.isChaining = isOn; onChange(); },
      CHAIN_LENGTH,
    };
  }

  window.Studio.createParty = createParty;
})();
