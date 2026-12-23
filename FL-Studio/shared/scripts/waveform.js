/* Misst eine Aufnahme für die Anzeige als Wellenform. */
(() => {
  'use strict';

  /** Höchster Ausschlag je Spalte, von 0 bis 1. */
  function measureColumns(samples, count) {
    const size = samples.length / count;
    return Array.from({ length: count }, (_, column) => {
      let peak = 0;
      for (let i = Math.floor(column * size); i < Math.floor((column + 1) * size); i++) peak = Math.max(peak, Math.abs(samples[i]));
      return peak;
    });
  }

  /** Zeichnet Balken um die Mittellinie. */
  function drawBars(pen, width, height, columns, color) {
    const step = width / columns.length;
    pen.fillStyle = color;
    columns.forEach((peak, index) => {
      const size = Math.max(Math.min(peak, 1) * height, 1);
      pen.fillRect(index * step, (height - size) / 2, Math.max(step * 0.7, 1), size);
    });
  }

  window.Studio.waveform = { measureColumns, drawBars };
})();
