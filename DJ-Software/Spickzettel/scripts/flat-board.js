/* Die Tafel als HTML, für die flache Ansicht. Ein Tipp auf eine Zeile wählt das Programm. */
(() => {
  'use strict';

  const { djPrograms } = window.Studio;
  const OPEN = 'noch nicht geprüft';

  /** @param {(name: string) => void} onProgram */
  function createFlatBoard(container, onProgram) {
    const head = document.createElement('p');
    head.className = 'flat-head';
    const rows = djPrograms.map(({ name, label }) => {
      const row = document.createElement('button');
      Object.assign(row, { type: 'button', className: 'flat-row' });
      row.innerHTML = `<span>${label}</span><b></b>`;
      row.addEventListener('click', () => onProgram(name));
      return row;
    });
    container.append(head, ...rows);
    let shown = null;

    return {
      show({ term, own }) {
        rows.forEach((row, index) => row.setAttribute('aria-pressed', String(index === own)));
        if (term === shown) return;
        shown = term;
        head.textContent = term.title;
        rows.forEach((row, index) => {
          const value = row.lastElementChild;
          value.textContent = term.names[index] ?? OPEN;
          value.classList.toggle('is-open', !term.names[index]);
          // Neu einsetzen startet die kleine Klappbewegung aus style.css.
          value.replaceWith(value.cloneNode(true));
        });
      },
    };
  }

  window.Studio.createFlatBoard = createFlatBoard;
})();
