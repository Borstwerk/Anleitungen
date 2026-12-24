/*
 * Zustand des Steckturms: welche Teile stecken, was der Klangregler tut und welches Teil auf die nächste Eins wartet.
 * Im Umbau (`isSwapping`) tauscht ein Teil immer mit seinem Gegenüber aus dem anderen Song.
 */
(() => {
  'use strict';

  const { stemParts } = window.Studio;
  const { parts: allParts, songs, partsOf } = stemParts;

  const BAR = 4;
  const REST = 8; // Schläge Ruhe zwischen zwei Handgriffen im Umbau

  /** @param {(atBeat?: number) => void} onChange `atBeat` nennt den Schlag, zu dem die Änderung gehört, sonst gilt sie sofort */
  function createStack(onChange) {
    const state = {
      parts: new Set(),
      hasB: true, // ist Song B schon dran?
      isReal: false, // bleiben Reste wie bei einer echten Trennung?
      isLowCut: false,
      isSwapping: false,
      waiting: null, // { kind, beat }
      lastSwap: -Infinity,
    };

    function setUp({ parts = partsOf('a'), ...setup } = {}) {
      Object.assign(state, { hasB: true, isReal: false, isLowCut: false, isSwapping: false, waiting: null, lastSwap: -Infinity, ...setup, parts: new Set(parts) });
      onChange();
    }

    const has = (id) => state.parts.has(id);
    const count = (kind) => allParts.filter((part) => part.kind === kind && has(part.id)).length;
    /** Stecken genau diese Teile und sonst nichts? */
    const isExactly = (ids) => ids.length === state.parts.size && ids.every(has);

    function toggle(id) {
      if (!state.parts.delete(id)) state.parts.add(id);
      onChange();
    }

    /** Merkt einen Tausch vor. Er passiert auf der nächsten Eins, frühestens nach der Ruhezeit. */
    function queueSwap(kind, beatNow) {
      if (state.waiting?.kind === kind) { state.waiting = null; return; }
      const earliest = Math.max(beatNow + 0.5, state.lastSwap + REST);
      state.waiting = { kind, beat: Math.ceil(earliest / BAR) * BAR };
    }

    /** Führt den vorgemerkten Tausch aus. */
    function swap() {
      const { kind, beat } = state.waiting;
      partsOf('a', kind).concat(partsOf('b', kind)).forEach((id) => { if (!state.parts.delete(id)) state.parts.add(id); });
      Object.assign(state, { waiting: null, lastSwap: beat });
      onChange(beat);
    }

    /** Teile, von denen noch etwas zu hören ist, obwohl sie weg sind. Ohne Rest des Songs gibt es auch keine Reste. */
    function residues() {
      if (!state.isReal) return new Set();
      const heard = songs.filter(({ side }) => partsOf(side).some(has)).map(({ side }) => side);
      return new Set(allParts.filter(({ id, side }) => heard.includes(side) && !has(id)).map(({ id }) => id));
    }

    return {
      state, has, count, isExactly, setUp, toggle, queueSwap, swap,
      mix: () => ({ parts: new Set(state.parts), residues: residues(), isLowCut: state.isLowCut }),
      /** Nach einem Neustart zählt der Takt wieder von vorn. */
      forgetTime() { Object.assign(state, { waiting: null, lastSwap: -Infinity }); },
      setReal(isOn) { state.isReal = isOn; onChange(); },
      setLowCut(isOn) { state.isLowCut = isOn; onChange(); },
      clear() { state.parts.clear(); onChange(); },
    };
  }

  window.Studio.createStack = createStack;
})();
