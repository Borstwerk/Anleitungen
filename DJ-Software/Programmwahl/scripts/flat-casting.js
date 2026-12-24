/* Die Bühne als HTML, für die flache Ansicht: sechs Karten zum Antippen. */
(() => {
  'use strict';

  const { djPrograms } = window.Studio;

  /** @param {(name: string) => void} onProgram */
  function createFlatCasting(container, onProgram) {
    const cards = djPrograms.map(({ name, label }) => {
      const card = document.createElement('button');
      Object.assign(card, { type: 'button', className: 'flat-card' });
      card.innerHTML = `<b>${label}</b><span></span>`;
      card.addEventListener('click', () => onProgram(name));
      container.append(card);
      return { name, card };
    });

    return {
      show({ results, chosen }) {
        cards.forEach(({ name, card }) => {
          const { verdict, sign } = results.get(name);
          card.dataset.verdict = verdict;
          card.setAttribute('aria-pressed', String(name === chosen));
          card.lastElementChild.textContent = sign;
        });
      },
    };
  }

  window.Studio.createFlatCasting = createFlatCasting;
})();
