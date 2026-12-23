/* Der Flugplan als Raster aus Knöpfen: eine Zeile je Spur, eine Spalte je Teil, so breit wie der Teil lang ist. */
(() => {
  'use strict';

  const { blueprints, flightPlan, createButtonGrid } = window.Studio;
  const { tracks } = blueprints;
  const { sections, TOTAL_BARS } = flightPlan;

  /**
   * @param {HTMLElement} container
   * @param {{ onToggle: (track: string, section: number) => void, onStart: (section: number) => void }} handlers
   */
  function createPlanBoard(container, { onToggle, onStart }) {
    container.classList.add('plan-board');
    container.style.setProperty('--columns', sections.map(({ bars }) => `minmax(0, ${bars}fr)`).join(' '));
    const heads = document.createElement('div');
    heads.className = 'plan-row plan-heads';
    heads.append(document.createElement('span'), ...sections.map(({ label, bars }, index) => {
      const head = document.createElement('button');
      head.type = 'button';
      head.innerHTML = `${label}<small>${bars} Takte</small>`;
      head.setAttribute('aria-label', `Ab ${label} abspielen`);
      head.addEventListener('click', () => onStart(index));
      return head;
    }));
    const rows = tracks.map(({ label, color }) => {
      const row = document.createElement('div');
      row.className = 'plan-row';
      row.style.setProperty('--track', color);
      row.innerHTML = `<b>${label}</b>`;
      return row;
    });
    const marker = document.createElement('div');
    marker.className = 'plan-marker';
    marker.setAttribute('aria-hidden', 'true');
    marker.innerHTML = '<i></i>';
    container.append(marker, heads, ...rows);
    const { cells } = createButtonGrid(rows, sections.length, (row, section) => onToggle(tracks[row].name, section));
    cells.forEach((line, row) => line.forEach((cell, index) => cell.setAttribute('aria-label', `${tracks[row].label} in ${sections[index].label}`)));

    return {
      show(plan) {
        cells.forEach((line, row) => line.forEach((cell, index) => cell.setAttribute('aria-pressed', String(plan[tracks[row].name][index]))));
      },
      /** @param {number | null} bar hörbare Stelle, null blendet die Rakete aus */
      mark(bar) {
        marker.hidden = bar === null;
        if (bar !== null) marker.style.setProperty('--at', bar / TOTAL_BARS);
      },
    };
  }

  window.Studio.createPlanBoard = createPlanBoard;
})();
