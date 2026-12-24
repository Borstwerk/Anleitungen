/* Schreibt Urteile und Vergleichstabelle auf die Seite. */
(() => {
  'use strict';

  const { djPrograms, offers, priceText, allPrices, answerLabel } = window.Studio;

  const HEADLINES = { yes: 'passt', maybe: 'unsicher', no: 'fällt durch' };
  const SHORT = new Map([[true, 'ja'], [false, 'nein'], [null, 'nicht geprüft']]);

  const createNode = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  };

  /** Bemerkungen zu einem Urteil. Was die Ausgabe sonst noch ausmacht, steht nur bei passenden dabei. */
  function createRemarks({ verdict, edition, remarks }) {
    const list = createNode('ul');
    const texts = [...remarks.map(({ text }) => text), ...(verdict !== 'no' && edition.note ? [edition.note] : [])];
    list.append(...texts.map((text) => createNode('li', text)));
    return list;
  }

  /** Überschrift zu einem Urteil: um welche Ausgabe geht es? */
  function titleOf({ verdict, edition, isWrongSystem }, isOnce) {
    if (isWrongSystem) return 'Läuft nicht auf deinem Gerät';
    return `${verdict === 'no' ? 'Am nächsten dran: ' : ''}${edition.title}, ${priceText(edition.price, isOnce)}`;
  }

  /** Alle sechs Urteile untereinander. */
  function showResults(container, results, isOnce) {
    container.replaceChildren(...djPrograms.map(({ name, label }) => {
      const result = results.get(name);
      const row = createNode('li');
      row.dataset.verdict = result.verdict;
      const verdict = createNode('p', HEADLINES[result.verdict], 'verdict');
      const why = createNode('div');
      why.append(createNode('b', titleOf(result, isOnce)), createRemarks(result));
      row.append(createNode('h3', label), verdict, why);
      return row;
    }));
  }

  const cellText = (value) => SHORT.get(value) ?? 'eingeschränkt';
  const systemText = (systems) => Object.entries(systems).map(([, version]) => version).filter(Boolean).join(', ');
  const musicText = (music) => (music.length ? music.map((service) => answerLabel('music', service)).join(', ') : 'keine genannt');

  /** Alle Ausgaben, unabhängig von den Antworten. */
  function fillTable(body) {
    djPrograms.forEach(({ name, label }) => offers[name].editions.forEach((edition, index) => {
      const program = offers[name];
      const row = createNode('tr');
      if (index === 0) {
        const head = createNode('th', label);
        head.scope = 'rowgroup';
        head.rowSpan = program.editions.length;
        row.append(head);
        row.className = 'is-first';
      }
      const title = createNode('th', edition.title);
      title.scope = 'row';
      row.append(title, ...[
        allPrices(edition.price), systemText(edition.systems ?? program.systems), cellText(edition.controller),
        cellText(edition.record && edition.recordNeedsController ? 'nur mit Controller' : edition.record), cellText(edition.stems), musicText(program.music),
      ].map((text) => createNode('td', text)));
      body.append(row);
    }));
  }

  Object.assign(window.Studio, { showResults, createRemarks, titleOf, fillOfferTable: fillTable });
})();
