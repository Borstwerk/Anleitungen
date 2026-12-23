/* Bedienfeld unter der Bäckerei: Aufnahme, Schnitt, Muster, Regler und Schalter. */
(() => {
  'use strict';

  const { recordings, cutModes, patterns, limits, describeSlice } = window.Studio;
  const element = (id) => document.getElementById(id);

  function createChips(container, entries, onPress) {
    const chips = new Map(entries.map(({ name, label }) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = label;
      chip.addEventListener('click', () => onPress(name));
      return [name, chip];
    }));
    container.prepend(...chips.values());
    return {
      chips,
      mark: (active) => chips.forEach((chip, name) => chip.setAttribute('aria-pressed', String(name === active))),
    };
  }

  function describeTempo(tempo, original, isCutItself) {
    if (tempo === original) return 'Originaltempo, die Scheiben schließen lückenlos an.';
    if (tempo < original) return `Langsamer als das Original (${original}). Die Scheiben bleiben gleich lang, dazwischen entstehen Lücken.`;
    if (isCutItself) return `Schneller als das Original (${original}). Jede Scheibe schneidet die vorige ab.`;
    return `Schneller als das Original (${original}). Die Scheiben überlappen und verschwimmen.`;
  }

  /** @param {object} handlers onSource, onMode, onPattern, onTempo, onHand(settings), onOption(name) */
  function createBakeryPanel({ onSource, onMode, onPattern, onTempo, onHand, onOption }) {
    const sources = createChips(element('sources'), Object.entries(recordings).map(([name, { label }]) => ({ name, label })), onSource);
    const modes = createChips(element('modes'), cutModes, onMode);
    const arrangements = createChips(element('patterns'), patterns, onPattern);
    const tempo = element('tempo');
    const pitch = element('pitch');
    Object.assign(tempo, limits.tempo);
    Object.assign(pitch, limits.pitch);
    tempo.addEventListener('input', () => onTempo(Number(tempo.value)));
    pitch.addEventListener('input', () => onHand({ pitch: Number(pitch.value) }));
    element('reversed').addEventListener('click', () => onHand({ isReversed: element('reversed').getAttribute('aria-pressed') !== 'true' }));
    ['isCutItself', 'isDeclicked'].forEach((name) => element(name).addEventListener('click', () => onOption(name)));

    const press = (id, isOn) => element(id).setAttribute('aria-pressed', String(isOn));

    return {
      /** @param {{ state, hand, count: number, originalTempo: number }} next */
      show({ state, hand, count, originalTempo }) {
        sources.mark(state.source);
        modes.mark(state.mode);
        arrangements.mark(state.pattern);
        patterns.forEach(({ name, isAvailable }) => { arrangements.chips.get(name).hidden = Boolean(isAvailable) && !isAvailable(state.source); });
        element('slice-count').textContent = count === 1 ? '1 Scheibe' : `${count} Scheiben`;
        tempo.value = state.tempo;
        element('tempo-value').textContent = `${state.tempo} BPM`;
        element('tempo-note').textContent = describeTempo(state.tempo, originalTempo, state.isCutItself);
        pitch.value = hand.pitch;
        element('pitch-value').textContent = hand.pitch ? `${hand.pitch > 0 ? '+' : '−'}${Math.abs(hand.pitch)} Halbtöne` : 'original';
        press('reversed', hand.isReversed);
        press('isCutItself', state.isCutItself);
        press('isDeclicked', state.isDeclicked);
        element('hand').textContent = `In der Hand: ${describeSlice(hand)}`;
      },
    };
  }

  window.Studio.createBakeryPanel = createBakeryPanel;
})();
