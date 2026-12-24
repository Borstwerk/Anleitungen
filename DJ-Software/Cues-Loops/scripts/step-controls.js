/* Die Tasten eines Schritts als gewöhnliche Knöpfe. */
(() => {
  'use strict';

  /** Aufschrift aus und an, Aussehen. Ohne zweite Aufschrift leuchtet der Knopf nur. */
  const BUTTONS = {
    a: ['Start', 'Anhalten', 'button is-a'],
    b: ['B starten', 'B anhalten', 'button is-b'],
    cue: ['CUE', null, 'button'],
    flag1: ['Fahne 1', null, 'chip'],
    flag2: ['Fahne 2', null, 'chip'],
    flag3: ['Fahne 3', null, 'chip'],
    flag4: ['Fahne 4', null, 'chip'],
    clear: ['Fahnen einsammeln', null, 'chip'],
    magnet: ['Magnet Q', null, 'chip'],
    slip: ['Slip', null, 'chip'],
    half: ['Halbieren', null, 'chip'],
    loop: ['Loop', null, 'button'],
    double: ['Verdoppeln', null, 'chip'],
    retry: ['Noch mal von vorn', null, 'text-button'],
  };
  const TOGGLES = new Set(['loop', 'magnet', 'slip']);

  /** @param {(name: string) => void} onKey */
  function createWalkControls(onKey) {
    function addButton(container, name) {
      const [text, activeText, className] = BUTTONS[name];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = className;
      button.textContent = text;
      button.addEventListener('click', () => onKey(name));
      container.append(button);
      return ({ lit, labels }) => {
        if (TOGGLES.has(name)) button.setAttribute('aria-pressed', String(lit.has(name)));
        const wanted = labels[name] ?? (activeText && lit.has(name) ? activeText : text);
        if (button.textContent !== wanted) button.textContent = wanted;
      };
    }

    return function build(step, container) {
      const updates = step.controls.map((name) => addButton(container, name));
      return (view) => updates.forEach((update) => update(view));
    };
  }

  window.Studio.createWalkControls = createWalkControls;
})();
