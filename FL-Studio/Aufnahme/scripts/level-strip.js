/* Zeichnet eine Aufnahme als Wellenform auf Papier: Zielbereich markiert, abgeschnittene Stellen rot. Für 3D und flach. */
(() => {
  'use strict';

  const { TARGET } = window.Studio.booth;
  const COLORS = { paper: '#f6ecd6', target: '#cfe3c4', line: '#c9b795', wave: '#2b1a26', clipped: '#d3311b' };
  const HEADROOM = 0.94; // Anteil der halben Höhe bis 0 dB

  const toShare = (decibels) => 10 ** (decibels / 20);

  function drawPaper(pen, width, height) {
    const middle = height / 2;
    const reach = middle * HEADROOM;
    pen.fillStyle = COLORS.paper;
    pen.fillRect(0, 0, width, height);
    const [low, high] = [TARGET.low, TARGET.high].map((value) => toShare(value) * reach);
    pen.fillStyle = COLORS.target;
    pen.fillRect(0, middle - high, width, high - low);
    pen.fillRect(0, middle + low, width, high - low);
    pen.fillStyle = COLORS.clipped;
    pen.fillRect(0, middle - reach - 1, width, 2);
    pen.fillRect(0, middle + reach - 1, width, 2);
    pen.fillStyle = COLORS.line;
    pen.fillRect(0, middle - 0.5, width, 1);
  }

  /** @param {number[]} columns Ausschläge je Spalte, gleichmäßig über die Breite verteilt */
  function drawStrip(pen, width, height, columns) {
    drawPaper(pen, width, height);
    const middle = height / 2;
    const reach = middle * HEADROOM;
    const step = width / columns.length;
    columns.forEach((peak, index) => {
      const size = Math.max(Math.min(peak, 1) * reach, 0.6);
      pen.fillStyle = peak >= 0.999 ? COLORS.clipped : COLORS.wave;
      pen.fillRect(index * step, middle - size, Math.max(step * 0.72, 1), size * 2);
    });
  }

  window.Studio.levelStrip = { HEADROOM, drawStrip };
})();
