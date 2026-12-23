/*
 * Klaviatur aus Knöpfen. Pfeiltasten gehen Ton für Ton weiter.
 * Was auf den Tasten steht, bestimmt die Seite über setLabels().
 */
(() => {
  'use strict';

  const { createKeyRange } = window.Studio;

  const ARROW_STEP = { ArrowLeft: -1, ArrowRight: 1 };
  const BLACK_WIDTH = 0.62;
  const CLICK_HOLD_MS = 450;

  /**
   * @param {object} options
   * @param {number} options.lowest tiefste Taste, muss ein C sein
   * @param {number} options.octaves
   * @param {(note: number) => void} options.onPress
   * @param {(note: number) => void} [options.onRelease] nur für Instrumente mit gehaltenen Tönen
   */
  function createKeyboard(container, { lowest, octaves, onPress, onRelease }) {
    const range = createKeyRange(lowest, octaves);
    const buttons = range.keys.map(buildKey);

    function buildKey({ note, isBlack, center }, index) {
      const button = document.createElement('button');
      const width = isBlack ? BLACK_WIDTH : 1;
      button.type = 'button';
      button.className = isBlack ? 'piano-key is-black' : 'piano-key';
      button.tabIndex = index ? -1 : 0;
      button.style.left = `${((center - width / 2) / range.whites) * 100}%`;
      button.style.width = `${(width / range.whites) * 100}%`;
      button.append(document.createElement('span'));
      button.addEventListener('keydown', (event) => moveByArrow(event, index));
      if (onRelease) listenForHold(button, note);
      else button.addEventListener('click', () => onPress(note));
      container.append(button);
      return button;
    }

    function listenForHold(button, note) {
      let isHeld = false;
      const release = () => {
        if (!isHeld) return;
        isHeld = false;
        onRelease(note);
      };
      button.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        button.setPointerCapture(event.pointerId);
        isHeld = true;
        onPress(note);
      });
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      // Enter, Leertaste und Vorleseprogramme lösen nur einen Klick ohne Zeiger aus.
      button.addEventListener('click', (event) => {
        if (event.detail !== 0) return;
        onPress(note);
        setTimeout(() => onRelease(note), CLICK_HOLD_MS);
      });
    }

    function moveByArrow(event, index) {
      const step = ARROW_STEP[event.key];
      if (!step) return;
      event.preventDefault();
      const next = buttons[(index + step + buttons.length) % buttons.length];
      buttons.forEach((button) => { button.tabIndex = button === next ? 0 : -1; });
      next.focus();
    }

    /** @param {(note: number) => { text: string, label: string, isInKey?: boolean, isRoot?: boolean }} labelOf */
    function setLabels(labelOf) {
      range.keys.forEach(({ note }, index) => {
        const { text, label, isInKey = true, isRoot = false } = labelOf(note);
        const button = buttons[index];
        button.classList.toggle('is-in-key', isInKey);
        button.classList.toggle('is-root', isRoot);
        button.firstChild.textContent = text;
        button.setAttribute('aria-label', label);
      });
    }

    /** @param {Map<number, string>} notes Töne, deren Tasten unten sind, mit Farbe: Akkordart oder 'melody' */
    function hold(notes) {
      range.keys.forEach(({ note }, index) => {
        buttons[index].classList.toggle('is-down', notes.has(note));
        buttons[index].dataset.quality = notes.get(note) ?? '';
      });
    }

    return { setLabels, hold };
  }

  window.Studio.createKeyboard = createKeyboard;
})();
