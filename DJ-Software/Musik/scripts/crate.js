/* Zustand der Plattenkiste: was die Songs verraten, wie sie stehen, was läuft, was in der Liste liegt und was der Gast will. */
(() => {
  'use strict';

  const { crateSongs: songs } = window.Studio;

  const LIST_SIZE = 4;
  const TAPS = { least: 8, keep: 16, pause: 2000, tolerance: 0.05 }; // Pause in Millisekunden

  /** Tonarten in der Reihenfolge der Zahlen: 1A, 1B, 2A, 2B … */
  const keyOrder = ({ code }) => parseInt(code, 10) * 2 + (code.endsWith('B') ? 1 : 0);

  function createCrate(onChange) {
    const state = {
      order: songs.map(({ name }) => name),
      sorting: null, // 'tempo', 'key', 'title' oder null
      isAnalyzed: false,
      tempos: {}, // angezeigtes Tempo je Song
      selected: null,
      heard: new Set(),
      list: [],
      taps: [],
      request: null, // { text, low, high, startedAt, seconds, wrong }
    };
    const songOf = (name) => songs.find((song) => song.name === name);
    const orders = { tempo: (song) => state.tempos[song.name], key: keyOrder, title: (song) => song.title };

    /** Stellt her, was ein Schritt voraussetzt, auch wenn jemand hineinspringt. */
    function setUp({ isAnalyzed, isFixed = false, sorting = null }) {
      Object.assign(state, { isAnalyzed, request: null, taps: [], heard: new Set() });
      songs.forEach((song) => { state.tempos[song.name] = isFixed ? song.tempo : (song.measured ?? song.tempo); });
      if (sorting) sort(sorting);
      else {
        state.sorting = null;
        state.order = songs.map(({ name }) => name);
      }
      onChange();
    }

    function analyze() {
      state.isAnalyzed = true;
      onChange();
    }

    function sort(by) {
      if (!state.isAnalyzed && by !== 'title') return;
      const value = orders[by];
      state.sorting = by;
      state.order = [...songs]
        .sort((a, b) => (by === 'title' ? a.title.localeCompare(b.title, 'de') : value(a) - value(b)))
        .map(({ name }) => name);
      onChange();
    }

    /** Song auflegen. Wartet ein Gast, bewertet er die Wahl. */
    function select(name) {
      if (state.selected !== name) state.taps = [];
      state.selected = name;
      state.heard.add(name);
      const { request } = state;
      if (request && request.seconds === null) {
        const { tempo } = songOf(name);
        request.verdict = tempo < request.low ? 'slow' : (tempo > request.high ? 'fast' : 'right');
        request.judgedAt = performance.now();
        if (request.verdict === 'right') request.seconds = Math.max(1, Math.round((performance.now() - request.startedAt) / 1000));
        else request.wrong++;
      }
      onChange();
    }

    function startRequest(request) {
      state.request = { ...request, startedAt: performance.now(), seconds: null, wrong: 0, verdict: null, judgedAt: 0 };
      onChange();
    }

    /** Verdoppelt oder halbiert das angezeigte Tempo des gewählten Songs. */
    function scaleTempo(factor) {
      if (!state.isAnalyzed || !state.selected) return;
      const tempo = state.tempos[state.selected] * factor;
      if (tempo < 40 || tempo > 300) return;
      state.tempos[state.selected] = tempo;
      if (state.sorting === 'tempo') sort('tempo');
      onChange();
    }

    function tap() {
      const now = performance.now();
      if (now - (state.taps.at(-1) ?? 0) > TAPS.pause) state.taps = [];
      state.taps = [...state.taps, now].slice(-TAPS.keep);
      onChange();
    }

    /** Getipptes Tempo: mittlerer Abstand, damit ein verrutschter Schlag wenig schadet. */
    function tappedTempo() {
      if (state.taps.length < 4) return null;
      return (60000 * (state.taps.length - 1)) / (state.taps.at(-1) - state.taps[0]);
    }

    /** Auch wer nur jeden zweiten Schlag tippt oder doppelt so schnell, hat den Takt gefunden. */
    function isTapRight() {
      const tempo = tappedTempo();
      if (!tempo || state.taps.length < TAPS.least || !state.selected) return false;
      return [0.5, 1, 2].some((factor) => Math.abs((tempo * factor) / songOf(state.selected).tempo - 1) < TAPS.tolerance);
    }

    function toggleList(name = state.selected) {
      if (!name) return;
      if (state.list.includes(name)) state.list = state.list.filter((entry) => entry !== name);
      else if (state.list.length < LIST_SIZE) state.list = [...state.list, name];
      onChange();
    }

    return { state, songs, songOf, setUp, analyze, sort, select, startRequest, scaleTempo, tap, tappedTempo, isTapRight, toggleList, LIST_SIZE, leastTaps: TAPS.least };
  }

  window.Studio.createCrate = createCrate;
})();
