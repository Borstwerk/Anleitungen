/* Baut Dateinamen nach einem festen Schema und zeigt, wie sie sich zwischen anderen Projekten einsortieren. */
(() => {
  'use strict';

  const { createChips } = window.Studio;

  const STAGES = [{ stage: '', label: 'ohne' }, ...['Idee', 'Arrangement', 'Mix', 'Final'].map((stage) => ({ stage, label: stage }))];
  const ORDERS = [{ order: 'title', label: 'Name vorne' }, { order: 'date', label: 'Datum vorne' }];
  const MAX_VERSIONS = 4;
  const NEIGHBOURS = [
    { title: 'Regenlied', info: '86 Em', stage: 'Mix', daysAgo: 3 },
    { title: 'Zugfahrt', info: '140 Cm', stage: 'Idee', daysAgo: 41 },
    { title: 'Abendbrot', info: '124 F', stage: 'Final', daysAgo: 190 },
  ];
  const UMLAUTS = { ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss' };
  const byName = new Intl.Collator('de', { numeric: true }).compare;

  /** Buchstaben ohne Umlaute und Akzente, alles andere wird zum Unterstrich. */
  const clean = (text) => text
    .replace(/[äöüÄÖÜß]/g, (letter) => UMLAUTS[letter])
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');

  function dateOf(daysAgo) {
    const day = new Date();
    day.setDate(day.getDate() - daysAgo);
    return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
  }

  function buildName({ title, info, stage, order, daysAgo = 0 }) {
    const parts = [clean(title) || 'Projekt', clean(info), clean(stage)];
    const date = dateOf(daysAgo);
    return (order === 'date' ? [date, ...parts] : [...parts, date]).filter(Boolean).join('_');
  }

  /**
   * @param {object} start title, info, stage, order
   * @param {(name: object) => void} onChange
   */
  function createNameLab(start, onChange) {
    const element = (id) => document.getElementById(id);
    let name = start;
    let versions = 1;

    const stageChips = createChips(element('name-stages'), STAGES, ({ stage }) => change({ stage }));
    const orderChips = createChips(element('name-orders'), ORDERS, ({ order }) => change({ order }));

    function change(changes) {
      name = { ...name, ...changes };
      render();
      onChange(name);
    }

    function listFiles() {
      const base = buildName(name);
      const own = Array.from({ length: versions }, (_, index) => ({ file: `${base}${index ? `_${index + 1}` : ''}`, isOwn: true }));
      const others = NEIGHBOURS.map((neighbour) => ({ file: buildName({ ...neighbour, order: name.order }), isOwn: false }));
      return [...own, ...others].sort((a, b) => byName(a.file, b.file));
    }

    function render() {
      element('name-result').textContent = `${buildName(name)}.flp`;
      element('name-files').replaceChildren(...listFiles().map(({ file, isOwn }) => {
        const row = document.createElement('li');
        row.className = isOwn ? 'is-own' : '';
        row.textContent = `${file}.flp`;
        return row;
      }));
      stageChips.forEach(({ stage, chip }) => chip.setAttribute('aria-pressed', String(stage === name.stage)));
      orderChips.forEach(({ order, chip }) => chip.setAttribute('aria-pressed', String(order === name.order)));
      element('add-version').textContent = versions < MAX_VERSIONS ? 'Neue Version speichern' : 'Wieder bei eins anfangen';
    }

    [['name-title', 'title'], ['name-info', 'info']].forEach(([id, field]) => {
      element(id).value = name[field];
      element(id).addEventListener('input', ({ target }) => change({ [field]: target.value }));
    });
    element('add-version').addEventListener('click', () => {
      versions = versions < MAX_VERSIONS ? versions + 1 : 1;
      render();
    });
    render();
  }

  Object.assign(window.Studio, { createNameLab, buildName });
})();
