/* Das Arrangement als Raster wie in der Playlist: Abschnitte nebeneinander, Spuren untereinander. */
(() => {
  'use strict';

  const { songForm, createButtonGrid, createSongChart } = window.Studio;
  const { TRACKS, TRACK_NAMES, SECTIONS } = songForm;

  const MIN_COLUMN = 46; // Pixel für den kürzesten Abschnitt, damit man ihn mit dem Finger trifft

  /** @param {{ onSection(index), onCell(index, trackName) }} handlers */
  function createSongBoard(container, { onSection, onCell }) {
    let chart = null;
    let grid = null;
    let heads = [];
    let shape = '';

    function createRow(label, content, color) {
      const row = document.createElement('div');
      row.className = 'board-row';
      const caption = document.createElement('span');
      caption.className = 'board-label';
      caption.textContent = label;
      if (color) caption.style.setProperty('--track', color);
      row.append(caption, content);
      return row;
    }

    function createColumns(label) {
      const columns = document.createElement('div');
      columns.className = 'board-columns';
      columns.setAttribute('role', 'group');
      columns.setAttribute('aria-label', label);
      return columns;
    }

    function rebuild(sections) {
      const shortest = Math.min(...sections.map(({ bars }) => bars));
      container.style.setProperty('--columns', sections.map(({ bars }) => `minmax(0, ${bars}fr)`).join(' '));
      container.style.setProperty('--board-width', `${(songForm.barsOf(sections) / shortest) * MIN_COLUMN}px`);

      const picture = document.createElement('div');
      chart = createSongChart(picture, { hasNames: false });
      const headRow = createColumns('Abschnitte');
      heads = sections.map(({ type, bars }, index) => {
        const head = document.createElement('button');
        head.type = 'button';
        head.className = 'board-head';
        head.innerHTML = '<b></b><small></small>';
        head.firstChild.textContent = SECTIONS[type].short ?? SECTIONS[type].label;
        head.lastChild.textContent = bars;
        head.setAttribute('aria-label', `${index + 1}. ${SECTIONS[type].label}, ${bars} Takte`);
        head.addEventListener('click', () => onSection(index));
        return head;
      });
      headRow.append(...heads);
      const rows = TRACK_NAMES.map((name) => createColumns(TRACKS[name].label));
      grid = createButtonGrid(rows, sections.length, (row, index) => onCell(index, TRACK_NAMES[row]));
      container.replaceChildren(
        createRow('Energie', picture), createRow('Takte', headRow),
        ...rows.map((row, index) => createRow(TRACKS[TRACK_NAMES[index]].label, row, TRACKS[TRACK_NAMES[index]].color)),
      );
    }

    function render(sections, selected) {
      const nextShape = sections.map(({ type, bars }) => `${type}${bars}`).join();
      if (nextShape !== shape) rebuild(sections);
      shape = nextShape;
      chart.draw(sections);
      heads.forEach((head, index) => head.setAttribute('aria-pressed', String(index === selected)));
      TRACK_NAMES.forEach((name, row) => sections.forEach(({ type, tracks }, index) => {
        const cell = grid.cells[row][index];
        cell.style.setProperty('--track', TRACKS[name].color);
        cell.setAttribute('aria-pressed', String(tracks.includes(name)));
        cell.setAttribute('aria-label', `${TRACKS[name].label} in Abschnitt ${index + 1}, ${SECTIONS[type].label}`);
      }));
    }

    /** @param {number | null} index hörbarer Abschnitt, @param {number | null} share Stelle im Song von 0 bis 1 */
    function setPosition(index, share) {
      grid.markColumn(index);
      chart.setPosition(share);
    }

    return { render, setPosition };
  }

  window.Studio.createSongBoard = createSongBoard;
})();
