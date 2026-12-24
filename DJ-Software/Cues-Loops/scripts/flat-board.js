/* Die flache Ansicht: das Spielbrett von oben mit Figuren, Fahnen, Startplatz und Zaun. */
(() => {
  'use strict';

  const { PART_NAMES, PART_SHADES, PART_BEATS, FLAG_COLORS, tracks } = window.Studio;

  const SIZE = { width: 1536, height: 600 };
  const LEFT = 178;
  const FIELD = 42;
  const ROW = { first: 28, pitch: 144, height: 118 };
  const PAWN = 21;
  const LIFT = 26; // Pixel je Einheit Sprunghöhe
  const COLORS = { back: '#3a2233', ink: '#2b1a26', light: '#fff6e3', fence: '#d5f5e3', los: '#e5431f' };
  const FULL_TURN = Math.PI * 2;

  const shade = (color, factor) => `#${[1, 3, 5].map((at) => Math.round(parseInt(color.slice(at, at + 2), 16) * factor).toString(16).padStart(2, '0')).join('')}`;
  const xOf = (col) => LEFT + col * FIELD;
  const topOf = (row) => ROW.first + row * ROW.pitch;

  function createFlatBoard() {
    const canvas = document.createElement('canvas');
    Object.assign(canvas, SIZE);
    const pen = canvas.getContext('2d');

    function write(text, x, y, size, align = 'center') {
      pen.font = `800 ${size}px Anybody, sans-serif`;
      pen.textAlign = align;
      pen.fillText(text, x, y);
    }

    function drawRow(name, row) {
      const top = topOf(row);
      pen.fillStyle = COLORS.light;
      write(name, 14, top + 70, name.length > 8 ? 25 : 29, 'left');
      for (let bar = 0; bar < PART_BEATS / 4; bar++) {
        const x = xOf(bar * 4);
        pen.fillStyle = shade(tracks.a.color, PART_SHADES[row]);
        pen.beginPath();
        pen.roundRect(x + 2, top, FIELD * 4 - 4, ROW.height, 9);
        pen.fill();
        pen.fillStyle = 'rgba(43, 26, 38, 0.24)';
        for (let beat = 1; beat < 4; beat++) pen.fillRect(x + beat * FIELD - 1, top + 34, 2, ROW.height - 44);
        pen.fillStyle = COLORS.ink;
        write(bar + 1, x + FIELD * 4 - 14, top + 27, 24, 'right'); // links stünden Fahnen davor
      }
    }

    function drawFence({ row, from, to }) {
      const top = topOf(row);
      pen.fillStyle = 'rgba(213, 245, 227, 0.5)';
      pen.strokeStyle = COLORS.fence;
      pen.lineWidth = 7;
      pen.beginPath();
      pen.roundRect(xOf(from), top - 6, (to - from) * FIELD, ROW.height + 12, 10);
      pen.fill();
      pen.stroke();
    }

    function drawStart({ col, row }) {
      const x = xOf(col);
      const top = topOf(row) + ROW.height - 26;
      pen.fillStyle = COLORS.los;
      pen.beginPath();
      pen.roundRect(x - 27, top, 54, 26, 5);
      pen.fill();
      pen.fillStyle = COLORS.light;
      write('LOS', x, top + 21, 21);
    }

    /** Eine Fahne steckt an der hinteren Kante. Ohne Magnet gesteckt steht sie schief zwischen zwei Feldern. */
    function drawFlag({ number, col, row, isCrooked }) {
      pen.save();
      pen.translate(xOf(col), topOf(row) + 62);
      if (isCrooked) pen.rotate(0.24);
      pen.fillStyle = COLORS.ink;
      pen.fillRect(-2.5, -76, 5, 76);
      pen.fillStyle = FLAG_COLORS[number - 1];
      pen.beginPath();
      pen.moveTo(2, -78);
      pen.lineTo(48, -60);
      pen.lineTo(2, -40);
      pen.fill();
      pen.fillStyle = COLORS.light;
      write(number, 15, -51, 24);
      pen.restore();
    }

    function drawPawn({ col, row, lift }, color, { isGhost = false, lane = 0 } = {}) {
      const x = xOf(col);
      const ground = topOf(row) + 84 + lane;
      const y = ground - 14 - lift * LIFT;
      const dot = (left, top, radius, fill) => { pen.fillStyle = fill; pen.beginPath(); pen.arc(left, top, radius, 0, FULL_TURN); pen.fill(); };
      pen.save();
      pen.fillStyle = 'rgba(43, 26, 38, 0.3)';
      pen.beginPath();
      pen.ellipse(x, ground + 14, 18, 6, 0, 0, FULL_TURN);
      pen.fill();
      pen.globalAlpha = isGhost ? 0.6 : 1;
      pen.fillStyle = color;
      pen.strokeStyle = COLORS.ink;
      pen.lineWidth = isGhost ? 0 : 3;
      pen.beginPath();
      pen.ellipse(x, y, PAWN, PAWN * 1.45, 0, 0, FULL_TURN);
      pen.fill();
      if (!isGhost) pen.stroke();
      [-8, 8].forEach((eye) => { dot(x + eye, y - 9, 6, '#ffffff'); dot(x + eye + 1, y - 8, 3, COLORS.ink); });
      pen.restore();
    }

    function draw({ pawns, flags, start, fence }) {
      pen.fillStyle = COLORS.back;
      pen.fillRect(0, 0, SIZE.width, SIZE.height);
      PART_NAMES.forEach(drawRow);
      fence.forEach(drawFence);
      if (start) drawStart(start);
      flags.forEach(drawFlag);
      if (pawns.ghost) drawPawn(pawns.ghost, '#ffffff', { isGhost: true });
      drawPawn(pawns.a, '#fff0b8');
      if (pawns.b) drawPawn(pawns.b, tracks.b.color, { lane: 16 }); // etwas weiter vorn, sonst verdeckt eine die andere
    }

    return { canvas, draw };
  }

  window.Studio.createFlatBoard = createFlatBoard;
})();
