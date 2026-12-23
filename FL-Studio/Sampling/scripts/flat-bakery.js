/* Laib und Brett als Knöpfe, für die flache Ansicht. Sie ist auch der Weg für Tastatur und Vorleseprogramm. */
(() => {
  'use strict';

  const { STEPS, createButtonGrid, waveform } = window.Studio;

  const COLUMNS = 8;
  const HOP_MS = 180;
  const POINTS = 160; // Messpunkte für den ganzen Laib

  const signed = (value) => `${value > 0 ? '+' : '−'}${Math.abs(value)}`;

  function describe({ slice, pitch, isReversed }) {
    return [`Scheibe ${slice + 1}`, pitch ? `${signed(pitch)} Halbtöne` : '', isReversed ? 'rückwärts' : ''].filter(Boolean).join(', ');
  }

  /**
   * @param {{ loaf: HTMLElement, board: HTMLElement }} nodes
   * @param {{ onSlice(index), onPlace(step) }} handlers
   */
  function createFlatBakery({ loaf, board }, { onSlice, onPlace }) {
    const rows = Array.from({ length: STEPS / COLUMNS }, () => {
      const row = document.createElement('div');
      row.className = 'board-row';
      board.append(row);
      return row;
    });
    const grid = createButtonGrid(rows, COLUMNS, (row, column) => onPlace(row * COLUMNS + column));
    const cells = grid.cells.flat();
    let slices = [];
    let current = null;

    function hop(node) {
      node.classList.add('is-hopping');
      setTimeout(() => node.classList.remove('is-hopping'), HOP_MS);
    }

    /** Zeichnet jede Scheibe als Stück der Wellenform. Ihre Breite ist ihre Dauer. */
    function setLoaf({ recording, slices: cuts, crust }) {
      const total = recording.samples.length;
      const outline = waveform.measureColumns(recording.samples, POINTS);
      loaf.style.setProperty('--crust', crust);
      loaf.replaceChildren(...cuts.map(({ start, end }, index) => {
        const part = outline.slice(Math.floor((start / total) * POINTS), Math.max(Math.ceil((end / total) * POINTS), Math.floor((start / total) * POINTS) + 2));
        const points = part.map((peak, point) => `${((point / (part.length - 1)) * 100).toFixed(1)} ${(100 - 26 - 70 * peak ** 0.7).toFixed(1)}`);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'loaf-slice';
        button.style.flexGrow = String((end - start) / total);
        button.setAttribute('aria-label', `Scheibe ${index + 1} nehmen und anhören`);
        button.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 100L${points.join('L')}L100 100z"/></svg><b>${index + 1}</b>`;
        button.addEventListener('click', () => onSlice(index));
        return button;
      }));
      slices = [...loaf.children];
    }

    function setBoard(places) {
      cells.forEach((cell, step) => {
        const place = places[step];
        cell.classList.toggle('is-served', Boolean(place));
        cell.classList.toggle('is-reversed', Boolean(place?.isReversed));
        cell.firstChild.textContent = place ? place.slice + 1 : '';
        cell.dataset.pitch = place?.pitch ? signed(place.pitch) : '';
        cell.setAttribute('aria-label', `Platz ${step + 1}: ${place ? describe(place) : 'leer'}`);
      });
    }

    const setHand = ({ slice }) => slices.forEach((node, index) => node.setAttribute('aria-pressed', String(index === slice)));

    /** @param {number | null} step der hörbare Platz */
    function showStep(step, place) {
      if (current !== null) cells[current].classList.remove('is-current');
      if (step !== null) cells[step].classList.add('is-current');
      current = step;
      if (!place) return;
      hop(cells[step]);
      if (slices[place.slice]) hop(slices[place.slice]);
    }

    return { setLoaf, setBoard, setHand, showStep };
  }

  Object.assign(window.Studio, { createFlatBakery, describeSlice: describe });
})();
