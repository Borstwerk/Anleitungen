/* Teileliste eines Bausatzes: ein Knopf pro Schritt, mit Nummer, Bauteil und Häkchen. */
(() => {
  'use strict';

  const { kits, kitRules } = window.Studio;

  /**
   * @param {HTMLOListElement} container
   * @param {(kit: string, step: number) => string} titleOf
   */
  function createPartList(container, { titleOf, onSelect }) {
    let shownKit = null;

    function build(kitName) {
      shownKit = kitName;
      const kit = kits[kitName];
      container.replaceChildren(...kit.steps.map((step, index) => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.style.setProperty('--track', kitRules.colorOf(kit, step));
        const [number, piece, title] = [['i', index + 1], ['b', step.piece], ['span', titleOf(kitName, index)]].map(([tag, text]) => {
          const node = document.createElement(tag);
          node.textContent = text;
          return node;
        });
        button.append(number, piece, title);
        button.addEventListener('click', () => onSelect(index));
        item.append(button);
        return item;
      }));
    }

    /** @param {{ builtUntil: number, current: number, isDone: (step: number) => boolean }} state */
    function render(kitName, { builtUntil, current, isDone }) {
      if (kitName !== shownKit) build(kitName);
      container.querySelectorAll('button').forEach((button, index) => {
        button.classList.toggle('is-built', index <= builtUntil);
        button.classList.toggle('is-done', isDone(index));
        if (index === current) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
      });
    }

    return { render };
  }

  window.Studio.createPartList = createPartList;
})();
