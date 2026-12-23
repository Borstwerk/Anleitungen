/* Zeichnet Schlagmuster als Raster und Noten als Piano Roll, jeweils mit einer Fassung zum Ablesen darunter. */
(() => {
  'use strict';

  const { BARS, STEPS_PER_BAR, LENGTH, noteName } = window.Studio.kitRules;
  const LEVEL_NAMES = { g: 'soft', x: 'normal', X: 'loud' };
  const BLACK_KEYS = [1, 3, 6, 8, 10];

  function create(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /* ---------- Raster ---------- */

  /** Fasst gleiche Takte zusammen: [{ first, last, cells }]. */
  function groupBars(pattern, rolls) {
    const groups = [];
    for (let bar = 0; bar < BARS; bar++) {
      const cells = [...pattern.slice(bar * STEPS_PER_BAR, (bar + 1) * STEPS_PER_BAR)]
        .map((level, step) => ({ level, roll: rolls[bar * STEPS_PER_BAR + step] }));
      const previous = groups.at(-1);
      if (previous && JSON.stringify(previous.cells) === JSON.stringify(cells)) previous.last = bar;
      else groups.push({ first: bar, last: bar, cells });
    }
    return groups;
  }

  function barLabel({ first, last }) {
    if (first === last) return `Takt ${first + 1}`;
    return first === 0 && last === BARS - 1 ? 'alle Takte' : `Takt ${first + 1} bis ${last + 1}`;
  }

  function describeCells(cells) {
    const listed = (wanted) => cells.map((cell, index) => ({ ...cell, step: index + 1 })).filter(wanted);
    const played = listed(({ level }) => level !== '.');
    const rolls = listed(({ roll }) => roll);
    if (rolls.length) return rolls.map(({ step, roll }) => `Schritt ${step}: ${roll} Schläge`).join(', ');
    if (played.length === STEPS_PER_BAR) return 'alle 16 Schritte';
    return `Schritt ${played.map(({ step }) => step).join(', ')}`;
  }

  /** @param {string[]} names Spuren, die untereinander stehen */
  function createGrid(kit, names) {
    const chart = create('div', 'grid-chart');
    names.forEach((name) => {
      const layer = kit.layers[name];
      const isRolls = layer.effect === 'rolls';
      const pattern = isRolls ? kit.layers[layer.target].pattern : layer.pattern;
      const groups = groupBars(pattern, isRolls ? layer.at : {});
      groups.forEach((group) => {
        const row = create('div', 'grid-row');
        row.style.setProperty('--track', layer.color);
        const title = groups.length > 1 ? barLabel(group) : layer.label;
        const cells = create('div', 'grid-cells');
        cells.setAttribute('aria-hidden', 'true');
        group.cells.forEach(({ level, roll }) => {
          const cell = create('i', LEVEL_NAMES[level] ? `is-${LEVEL_NAMES[level]}` : '', roll);
          if (isRolls && !roll) cell.classList.add('is-faded');
          cells.append(cell);
        });
        row.append(create('b', '', title), cells, create('p', '', describeCells(group.cells)));
        chart.append(row);
      });
    });
    return chart;
  }

  /* ---------- Piano Roll ---------- */

  function createRoll(kit, name) {
    const { notes, color, label } = kit.layers[name];
    const pitches = notes.flatMap(([, , pitch]) => pitch);
    const low = Math.min(...pitches) - 1;
    const high = Math.max(...pitches) + 1;
    const rows = high - low + 1;
    const used = new Set(pitches);
    const percent = (share) => `${share * 100}%`;

    const roll = create('div', 'roll-chart');
    roll.style.setProperty('--rows', rows);
    roll.style.setProperty('--track', color);
    const keys = create('div', 'roll-keys');
    const paper = create('div', 'roll-paper');
    [keys, paper].forEach((node) => node.setAttribute('aria-hidden', 'true'));
    for (let note = high; note >= low; note--) {
      const isBlack = BLACK_KEYS.includes(note % 12);
      keys.append(create('span', isBlack ? 'is-black' : '', used.has(note) ? noteName(note) : ''));
      if (!isBlack) continue;
      const lane = create('i', 'roll-lane');
      lane.style.top = percent((high - note) / rows);
      paper.append(lane);
    }
    notes.forEach(([start, length, pitch]) => [pitch].flat().forEach((note) => {
      const bar = create('i', 'roll-note');
      Object.assign(bar.style, { left: percent(start / LENGTH), width: percent(Math.min(length, LENGTH - start) / LENGTH), top: percent((high - note) / rows) });
      paper.append(bar);
    }));
    roll.append(keys, paper);

    const chart = create('div', 'note-chart');
    chart.append(roll, createNoteText(notes, label));
    return chart;
  }

  /** Je Takt eine Zeile mit Tonnamen. Akkorde stehen mit Plus, wiederholte Akkorde nur einmal. */
  function createNoteText(notes, label) {
    const list = create('dl', 'note-text');
    list.setAttribute('aria-label', label);
    for (let bar = 0; bar < BARS; bar++) {
      const inBar = notes.filter(([start]) => Math.floor(start / STEPS_PER_BAR) === bar);
      if (!inBar.length) continue;
      const names = inBar.map(([, , pitch]) => [pitch].flat().map(noteName).join(' + '));
      const isRepeated = names.length > 1 && names.every((entry) => entry === names[0]);
      const starts = inBar.map(([start]) => (start % STEPS_PER_BAR) + 1).join(', ');
      const longest = Math.max(...inBar.map(([, length]) => length));
      const entry = create('div');
      entry.append(
        create('dt', '', longest > STEPS_PER_BAR ? `Takt ${bar + 1} und ${bar + 2}` : `Takt ${bar + 1}`),
        create('dd', '', `${isRepeated ? names[0] : names.join(', ')}${isStepWorthNaming(inBar) ? ` auf Schritt ${starts}` : ''}`));
      list.append(entry);
    }
    return list;
  }

  /** Ganze Takte und durchlaufende Achtel erklären sich selbst. */
  function isStepWorthNaming(notes) {
    const isWhole = notes.length === 1 && notes[0][1] >= STEPS_PER_BAR;
    const isSteady = notes.length === STEPS_PER_BAR / 2;
    return !isWhole && !isSteady;
  }

  window.Studio.noteCharts = { createGrid, createRoll };
})();
