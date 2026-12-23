/* Brett aus beschrifteten Zeilen zum An- und Ausschalten: dient als Step Sequencer, Piano Roll und Playlist. */
(() => {
  'use strict';

  const { createButtonGrid } = window.Studio;

  /**
   * @param {object} options
   * @param {{ label: string, color: string }[]} options.rows
   * @param {number} options.columns
   * @param {(row: number, column: number) => void} options.onPress
   * @param {(row: number, column: number) => string} options.describe Name eines Felds für Vorleseprogramme
   */
  function createBoard(container, { rows, columns, onPress, describe }) {
    const lines = rows.map(({ label, color }) => {
      const line = document.createElement('div');
      const name = document.createElement('span');
      const cells = document.createElement('div');
      line.className = 'board-line';
      line.style.setProperty('--track', color);
      name.className = 'board-label';
      name.textContent = label;
      cells.className = 'board-cells';
      cells.setAttribute('role', 'group');
      cells.setAttribute('aria-label', label);
      line.append(name, cells);
      container.append(line);
      return cells;
    });
    const { cells, markColumn } = createButtonGrid(lines, columns, onPress);
    cells.forEach((line, row) => line.forEach((cell, column) => cell.setAttribute('aria-label', describe(row, column))));

    return {
      markColumn,
      /** @param {(row: number, column: number) => boolean} isOn */
      show(isOn) {
        cells.forEach((line, row) => line.forEach((cell, column) => cell.setAttribute('aria-pressed', String(Boolean(isOn(row, column))))));
      },
    };
  }

  window.Studio.createBoard = createBoard;
})();
