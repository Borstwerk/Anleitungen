/* Baut Ziele, Neuzugänge, Zahlen und Preise aus den Daten in editions.js, goals.js und prices.js. */
(() => {
  'use strict';

  const { editions, editionAdditions, goalGroups, editionPrices } = window.Studio;
  const { prices } = editionPrices;

  const euro = (value) => `${value.toLocaleString('de-DE')}\u00a0€`;
  const nameOf = (id) => editions.find((edition) => edition.id === id).name;

  /** „169 € statt 229 €“, ohne Aktion nur der Preis. */
  function priceText(id) {
    const { now, regular } = prices[id];
    return now === regular ? euro(now) : `${euro(now)} statt ${euro(regular)}`;
  }

  const goalHtml = ({ id, title, detail, needs }) => `<label class="goal">
      <input type="checkbox" value="${id}"><span><b>${title}</b> ${detail}</span><small data-edition="${needs}">${nameOf(needs)}</small></label>`;

  const goalsHtml = () => goalGroups.map(({ label, goals }) => `<fieldset><legend>${label}</legend>${goals.map(goalHtml).join('')}</fieldset>`).join('');

  const entryHtml = ([name, purpose]) => `<li><b>${name}</b>${purpose ? ` ${purpose}` : ''}</li>`;

  const additionsHtml = () => editions.filter(({ id }) => editionAdditions[id]).map(({ id, name }) => `<article>
      <h3>${name}</h3>
      ${editionAdditions[id].map(([label, entries]) => `<h4>${label}</h4><ul>${entries.map(entryHtml).join('')}</ul>`).join('')}</article>`).join('');

  const NUMBERS = [
    ['Audio aufnehmen', ({ recording }) => recording], ['Audio-Clips in der Playlist', ({ clips }) => clips], ['Songs in Spuren trennen', ({ stems }) => stems],
    ['Instrumente', ({ counts }) => counts.instruments], ['Effekte', ({ counts }) => counts.effects], ['Audio-Editoren', ({ counts }) => counts.editors],
  ];

  function fillNumbers(table) {
    table.tHead.innerHTML = `<tr><td></td>${editions.map(({ name }) => `<th scope="col">${name}</th>`).join('')}</tr>`;
    table.tBodies[0].innerHTML = NUMBERS.map(([label, read]) => `<tr><th scope="row">${label}</th>${editions.map((edition) => `<td>${read(edition)}</td>`).join('')}</tr>`).join('');
  }

  function fillPrices(table) {
    table.tBodies[0].innerHTML = editions.map(({ id, name }, index) => {
      const smaller = prices[editions[index - 1]?.id];
      const { now, regular } = prices[id];
      const step = smaller ? `${euro(now - smaller.now)}, regulär ${euro(regular - smaller.regular)}` : '–';
      return `<tr><th scope="row">${name}</th><td><b>${euro(now)}</b></td><td>${euro(regular)}</td><td>${step}</td></tr>`;
    }).join('');
  }

  window.Studio.editionTables = { goalsHtml, additionsHtml, fillNumbers, fillPrices, priceText, nameOf };
})();
