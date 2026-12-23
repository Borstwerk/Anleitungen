/* Eingabe von Kombinationen: angeklickte Umschalttasten bleiben unten, bis eine andere Taste folgt. Auf Wunsch zählt auch die echte Tastatur. */
(() => {
  'use strict';

  const { MODIFIERS } = window.Studio.keyLayouts;

  /** @param {{ onHold: (held: string[]) => void, onFire: (combo: { modifiers: string[], key: string }) => void }} handlers */
  function createKeyInput({ onHold, onFire }) {
    let held = [];

    function hold(next) {
      held = next;
      onHold(held);
    }

    return {
      press(key) {
        if (MODIFIERS.includes(key)) {
          hold(held.includes(key) ? held.filter((other) => other !== key) : [...held, key]);
          return;
        }
        const combo = { modifiers: held, key };
        held = [];
        onFire(combo);
      },
      hold,
      clear() { held = []; },
    };
  }

  /* ---------- Echte Tastatur ---------- */

  const KEYS = {
    ' ': 'space', Escape: 'esc', Backspace: 'delete', Enter: 'return', Tab: 'tab', Insert: 'insert', Delete: 'del',
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  };
  const MODIFIER_KEYS = ['Control', 'Meta', 'Alt', 'Shift'];
  const SWAPPED = { y: 'z', z: 'y' };

  const heldBy = ({ ctrlKey, metaKey, altKey, shiftKey }) => [ctrlKey || metaKey ? 'cmd' : '', altKey ? 'option' : '', shiftKey ? 'shift' : ''].filter(Boolean);

  /** Umschalttasten ändern das Zeichen, etwa Option+Q. Dann entscheidet der Platz auf der deutschen Tastatur. */
  function letterOf({ key, code }) {
    if (/^[a-zäöüß0-9]$/i.test(key)) return key.toLowerCase();
    const place = code.replace(/^(Key|Digit)/, '').toLowerCase();
    return SWAPPED[place] ?? place;
  }

  /** Fn meldet der Browser nicht. Auf dem Mac verrät es sich an der Taste, die ankommt. */
  function comboOf(event, system) {
    const modifiers = heldBy(event);
    const isMac = system === 'macOS';
    if (isMac && event.code === 'NumpadEnter') return { modifiers: ['fn', ...modifiers], key: 'return' };
    if (isMac && event.key === 'Delete') return { modifiers: ['fn', ...modifiers], key: 'delete' };
    return { modifiers, key: KEYS[event.key] ?? letterOf(event) };
  }

  const isTyping = ({ target }) => Boolean(target.closest?.('input[type=search], select'));
  /** Tab muss weiterspringen, und Leertaste oder Enter müssen Knöpfe auslösen. */
  const belongsToPage = (event) => event.key === 'Tab' || (['Enter', ' '].includes(event.key) && Boolean(event.target.closest?.('button, a, input, summary')) && !heldBy(event).length);

  /**
   * @param {object} options
   * @param {() => boolean} options.isOn
   * @param {() => string} options.getSystem
   * @param {ReturnType<typeof createKeyInput>} options.input
   * @param {(combo: object) => void} options.onFire
   */
  function connectRealKeyboard({ isOn, getSystem, input, onFire }) {
    let hasFired = false;

    // In der Einfangphase, damit Leertaste und Pfeile nicht zusätzlich die Bühne steuern.
    document.addEventListener('keydown', (event) => {
      if (!isOn() || isTyping(event) || belongsToPage(event)) return;
      event.stopPropagation();
      if (event.repeat) {
        event.preventDefault();
        return;
      }
      if (MODIFIER_KEYS.includes(event.key)) {
        hasFired = false;
        input.hold(heldBy(event));
        return;
      }
      event.preventDefault();
      hasFired = true;
      input.clear();
      onFire(comboOf(event, getSystem()));
    }, { capture: true });

    document.addEventListener('keyup', (event) => {
      if (isOn() && !hasFired && MODIFIER_KEYS.includes(event.key) && !isTyping(event)) input.hold(heldBy(event));
    });
  }

  Object.assign(window.Studio, { createKeyInput, connectRealKeyboard });
})();
