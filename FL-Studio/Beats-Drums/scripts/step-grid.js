/* Der Takt als Raster aus Knöpfen, wie im Channel Rack: eine Zeile pro Spur, 16 Schritte. */
(() => {
  'use strict';

  const { drumTracks, groove: rules, createButtonGrid } = window.Studio;

  function createStepGrid(container, { onStep, onListen }) {
    const rows = drumTracks.map(buildRow);
    const { cells, markColumn } = createButtonGrid(rows, rules.STEPS, (row, step) => onStep(drumTracks[row].id, step));

    function buildRow({ id, name, color }) {
      const line = document.createElement('div');
      line.className = 'grid-row';
      line.style.setProperty('--track', color);
      const label = document.createElement('button');
      label.type = 'button';
      label.className = 'grid-label';
      label.textContent = name;
      label.title = `${name} anhören`;
      label.addEventListener('click', () => onListen(id));
      const steps = document.createElement('div');
      steps.className = 'grid-steps';
      steps.setAttribute('role', 'group');
      steps.setAttribute('aria-label', name);
      line.append(label, steps);
      container.append(line);
      return steps;
    }

    function render(groove) {
      drumTracks.forEach(({ id, name }, row) => groove.rows[id].forEach(({ level, roll }, step) => {
        const cell = cells[row][step];
        const { velocity, label } = rules.LEVELS[level];
        const isRoll = level && roll > 1;
        cell.style.setProperty('--level', velocity);
        cell.style.setProperty('--offset', level ? rules.offsetOf(groove, id, step) : 0);
        cell.firstChild.textContent = isRoll ? roll : '';
        cell.setAttribute('aria-label', `${name}, Schritt ${step + 1}: ${label}${isRoll ? `, Roll mit ${roll} Schlägen` : ''}`);
      }));
    }

    return { render, setStep: markColumn };
  }

  window.Studio.createStepGrid = createStepGrid;
})();
