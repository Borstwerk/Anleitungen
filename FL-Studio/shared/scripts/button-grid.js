/*
 * Raster aus Knöpfen mit Tastaturbedienung: Mit Tab kommt man einmal hinein, danach bewegen die Pfeiltasten.
 */
(() => {
  'use strict';

  const MOVES = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };

  /**
   * @param {HTMLElement[]} rows ein Behälter pro Zeile, von oben nach unten
   * @param {number} columns
   * @param {(row: number, column: number) => void} onPress
   */
  function createButtonGrid(rows, columns, onPress) {
    const cells = rows.map((container, row) => Array.from({ length: columns }, (_, column) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'cell';
      cell.tabIndex = -1;
      cell.append(document.createElement('i'));
      cell.addEventListener('click', () => onPress(row, column));
      cell.addEventListener('focus', () => moveEntry(cell));
      cell.addEventListener('keydown', (event) => moveByArrow(event, row, column));
      container.append(cell);
      return cell;
    }));
    let entry = cells[0][0];
    let markedColumn = null;
    entry.tabIndex = 0;

    function moveEntry(cell) {
      entry.tabIndex = -1;
      entry = cell;
      cell.tabIndex = 0;
    }

    function moveByArrow(event, row, column) {
      const move = MOVES[event.key];
      if (!move) return;
      event.preventDefault();
      const nextRow = (row + move[0] + cells.length) % cells.length;
      cells[nextRow][(column + move[1] + columns) % columns].focus();
    }

    /** Hebt die hörbare Spalte hervor, `null` löscht die Markierung. */
    function markColumn(column) {
      if (column === markedColumn) return;
      const mark = (index, isOn) => cells.forEach((row) => row[index].classList.toggle('is-current', isOn));
      if (markedColumn !== null) mark(markedColumn, false);
      if (column !== null) mark(column, true);
      markedColumn = column;
    }

    return { cells, markColumn };
  }

  window.Studio.createButtonGrid = createButtonGrid;
})();
