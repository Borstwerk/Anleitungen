/* Flache Tastatur aus echten Knöpfen. */
(() => {
  'use strict';

  const { layouts, COLUMNS, ROWS } = window.Studio.keyLayouts;
  const { keyName } = window.Studio.notation;
  const NAMES = { ctrl: 'Control', caps: 'Feststelltaste', altgr: 'AltGr', win: 'Windows', power: 'Ein und aus' };

  function createFlatKeyboard(container, onPress) {
    let buttons = [];

    function createButton(key, system) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'key';
      button.classList.toggle('is-modifier', key.isModifier);
      button.textContent = key.label;
      button.setAttribute('aria-label', NAMES[key.id] ?? keyName(key.id, system));
      Object.entries({ left: key.x / COLUMNS, top: key.y / ROWS, width: key.width / COLUMNS, height: key.height / ROWS })
        .forEach(([side, part]) => { button.style[side] = `${part * 100}%`; });
      button.addEventListener('click', () => onPress(key.id));
      return { id: key.id, isModifier: key.isModifier, button };
    }

    return {
      setSystem(system) {
        buttons = layouts[system].map((key) => createButton(key, system));
        container.replaceChildren(...buttons.map(({ button }) => button));
      },
      /** @param {{ steps: string[], useful: Set<string>, tone: string }} pose */
      show({ steps, useful, tone }) {
        container.dataset.tone = tone;
        buttons.forEach((entry) => {
          const { id, isModifier, button } = entry;
          const isFirst = buttons.find((other) => other.id === id) === entry; // Shift und Strg gibt es doppelt, gedrückt zeigt sich die linke
          button.classList.toggle('is-useful', useful.has(id));
          button.classList.toggle('is-down', isFirst && steps.includes(id));
          if (isModifier) button.setAttribute('aria-pressed', steps.includes(id));
        });
      },
    };
  }

  window.Studio.createFlatKeyboard = createFlatKeyboard;
})();
