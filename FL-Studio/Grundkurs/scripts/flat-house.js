/* Das Haus als Zeichnung aus Knöpfen. Sie ist auch der Weg für Tastatur und Vorleseprogramm. */
(() => {
  'use strict';

  const { houseSong, theory } = window.Studio;
  const { rooms, drums, tracks, kits, STEPS_PER_BAR, MELODY_STEPS, CLIPS } = houseSong;

  /** Kästchenmuster als SVG. `colorAt` liefert je Kästchen eine Farbe oder nichts. */
  function drawCells(columns, rowCount, colorAt) {
    const cells = Array.from({ length: columns * rowCount }, (_, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      return `<rect x="${column + 0.08}" y="${row + 0.1}" width="0.84" height="0.8" rx="0.12" fill="${colorAt(row, column) || '#5b4152'}"/>`;
    });
    return `<svg viewBox="0 0 ${columns} ${rowCount}" preserveAspectRatio="none" aria-hidden="true">${cells.join('')}</svg>`;
  }

  const drawJars = (kit) => Object.entries(kits).map(([name, { label }]) => `<i class="flat-jar${name === kit ? ' is-chosen' : ''}">${label}</i>`).join('');
  const drawLevels = (levels) => tracks.map(({ name, color }) => `<i class="flat-level" style="height:${levels[name]}%;background:${color}"></i>`).join('');

  const drawings = {
    browser: ({ kit }) => drawJars(kit),
    rack: ({ steps }) => drawCells(STEPS_PER_BAR, drums.length, (row, step) => steps[drums[row].name][step] && '#ffb52e'),
    piano: ({ melody }) => drawCells(MELODY_STEPS, theory.MELODY_NOTES.length, (row, column) => (melody[column] === row ? '#efa3a6' : null)),
    playlist: ({ clips }) => drawCells(CLIPS, tracks.length, (row, clip) => clips[tracks[row].name][clip] && tracks[row].color),
    mixer: ({ levels }) => drawLevels(levels),
  };

  /** @param {(name: string) => void} onWindow */
  function createFlatHouse(container, onWindow) {
    const beat = document.createElement('div');
    beat.className = 'flat-clock';
    beat.setAttribute('aria-hidden', 'true');
    beat.textContent = '1';
    const windows = rooms.map(({ name, title, color, cap }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'flat-window';
      button.style.setProperty('--room', color);
      button.style.gridArea = name;
      button.setAttribute('aria-label', title);
      button.innerHTML = `<span class="flat-inside flat-${name}"></span><span class="flat-sign"><kbd data-windows="${cap.windows}">${cap.mac}</kbd> ${title}</span>`;
      button.addEventListener('click', () => onWindow(name));
      return { name, button, inside: button.firstChild };
    });
    container.append(beat, ...windows.map(({ button }) => button));

    return {
      show(song, open) {
        windows.forEach(({ name, button, inside }) => {
          button.setAttribute('aria-pressed', String(open.has(name)));
          inside.innerHTML = drawings[name](song);
        });
      },
      /** @param {number | null} place hörbarer Schritt */
      showPlace(place) { beat.textContent = place === null ? '1' : String((Math.floor(place / 4) % 4) + 1); },
    };
  }

  window.Studio.createFlatHouse = createFlatHouse;
})();
