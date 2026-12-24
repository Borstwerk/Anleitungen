/* Die Teile eines Schritts als gewöhnliche Knöpfe und Schieber neben dem Text. */
(() => {
  'use strict';

  const { djEffects, createMixSlider } = window.Studio;

  const deckLabel = (deck) => `Deck ${deck.toUpperCase()}`;
  const effectLabel = (key) => djEffects.find(({ name }) => name === key).label;

  /** @param {{ onKey(deck, key), onScratch(deck), onControl(deck, control, value) }} handlers */
  function createStepControls(booth, handlers) {
    function createButton(container, className, onPress) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = className;
      button.addEventListener('click', onPress);
      container.append(button);
      return button;
    }

    function addKey(container, { deck, key }) {
      const button = createButton(container, key === 'play' ? `button is-${deck}` : 'chip', () => handlers.onKey(deck, key));
      return (lit) => {
        const isOn = lit[deck].has(key);
        const label = { play: `${deckLabel(deck)} ${isOn ? 'stoppen' : 'starten'}`, sync: `Sync ${deckLabel(deck)}` }[key] ?? effectLabel(key);
        if (button.textContent !== label) button.textContent = label;
        button.setAttribute('aria-pressed', String(isOn));
      };
    }

    function addScratch(container, { deck }) {
      createButton(container, 'chip', () => handlers.onScratch(deck)).textContent = 'Einmal scratchen';
      return () => {};
    }

    function addSlider(container, { deck, control }) {
      const slider = createMixSlider(container, deck, control, handlers.onControl, true);
      return () => slider.show(booth.scene, { a: booth.tempoOf('a'), b: booth.tempoOf('b') });
    }

    const add = { key: addKey, scratch: addScratch, slider: addSlider };

    return function build(step, container) {
      // Ohne laufendes Deck ist nichts zu hören, also gehört sein Startknopf dazu.
      const starts = (step.needs ?? []).map((deck) => ({ kind: 'key', deck, key: 'play' }));
      const updates = [...starts, ...step.controls].map((entry) => add[entry.kind](container, entry));
      return (lit) => updates.forEach((update) => update(lit));
    };
  }

  window.Studio.createStepControls = createStepControls;
})();
