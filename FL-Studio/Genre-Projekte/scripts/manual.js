/*
 * Die Bauanleitung: Die Schritte stehen fertig im HTML, hier kommen Bilder, Hörknöpfe und Häkchen dazu.
 * Sichtbar ist immer eine Seite.
 */
(() => {
  'use strict';

  const { kits, noteCharts } = window.Studio;

  function createManual(container, { onListen, onDone }) {
    const pages = Object.fromEntries([...container.querySelectorAll('[data-kit]')]
      .map((group) => [group.dataset.kit, [...group.querySelectorAll('article')].map((article, step) => createPage(article, group.dataset.kit, step))]));

    function createPage(article, kitName, step) {
      const kit = kits[kitName];
      const { piece, adds = [] } = kit.steps[step];
      const heading = article.querySelector('h3');
      const title = heading.textContent;
      const number = document.createElement('span');
      Object.assign(number, { className: 'page-number', textContent: step + 1 });
      number.setAttribute('aria-hidden', 'true');
      const caption = document.createElement('p');
      Object.assign(caption, { className: 'page-piece', textContent: `Bauteil: ${piece}` });
      article.prepend(number);
      heading.after(caption);
      article.querySelectorAll('[data-grid]').forEach((slot) => slot.append(noteCharts.createGrid(kit, slot.dataset.grid.split(' '))));
      article.querySelectorAll('[data-roll]').forEach((slot) => slot.append(noteCharts.createRoll(kit, slot.dataset.roll)));

      const tools = document.createElement('div');
      tools.className = 'page-tools';
      const isAudible = kit.steps.slice(0, step + 1).some((entry) => entry.adds);
      const hasTone = adds.some((name) => !kit.layers[name].effect);
      const listeners = [
        isAudible && ['Bis hier hören', 'until'],
        hasTone && ['Nur dieses Teil', 'only'],
      ].filter(Boolean).map(([text, part]) => {
        const button = document.createElement('button');
        Object.assign(button, { type: 'button', className: 'chip', textContent: text });
        button.dataset.part = part;
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', () => onListen(part));
        return button;
      });
      const check = document.createElement('label');
      check.className = 'check';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.addEventListener('change', () => onDone(step, box.checked));
      check.append(box, ' in FL Studio erledigt');
      tools.append(...listeners, check);
      article.append(tools);
      return { article, title, box, listeners };
    }

    /** @param {string | null} playing welcher Hörknopf gerade läuft */
    function render(kitName, step, { isDone, playing }) {
      Object.entries(pages).forEach(([name, list]) => list.forEach(({ article, box, listeners }, index) => {
        article.hidden = name !== kitName || index !== step;
        if (name === kitName) box.checked = isDone(index);
        listeners.forEach((button) => button.setAttribute('aria-pressed', String(!article.hidden && button.dataset.part === playing)));
      }));
    }

    return {
      render,
      titleOf: (kitName, step) => pages[kitName][step].title,
      focus: (kitName, step) => {
        const heading = pages[kitName][step].article.querySelector('h3');
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      },
    };
  }

  window.Studio.createManual = createManual;
})();
