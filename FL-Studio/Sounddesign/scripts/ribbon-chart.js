/* Das Klangband von der Seite, als Zeichnung: für die flache Ansicht, das Labor und die Steckbriefe. */
(() => {
  'use strict';

  const { Studio } = window;
  const { COUNTS, AMPLITUDE, STEP, SPEED } = Studio.ribbonScale;
  const { PARAMETERS, toPosition } = Studio.parameters;

  const COLORS = { band: '#f2b21c', edge: '#2b1a26', roller: '#d9481c', jaw: '#f0e2c4', post: '#5f4555' };
  const LIVE = COUNTS.raw + COUNTS.squeeze;
  const HEADROOM = 1.9; // Bildhöhe in Bandamplituden nach oben und unten
  const JAW_WIDTH = 0.012; // in Bildbreiten

  /** Zeichnet Band, Walze und Backen passend zur Größe des Elements. */
  function createRibbonChart(canvas, ribbon) {
    const pen = canvas.getContext('2d');

    function draw() {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width) return;
      const ratio = Math.min(window.devicePixelRatio, 2);
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, width, height);
      const { heights } = ribbon;
      const { cutoff, level } = ribbon.state();
      const middle = height / 2;
      const unit = middle / HEADROOM;
      const xAt = (index) => (index / (heights.length - 1)) * width;

      drawRoller(xAt(COUNTS.raw + COUNTS.squeeze * 0.25), middle, unit, toPosition(PARAMETERS.cutoff, cutoff));
      pen.beginPath();
      heights.forEach((value, index) => pen.lineTo(xAt(index), middle - (value / AMPLITUDE) * unit));
      pen.lineJoin = 'round';
      pen.lineWidth = Math.max(3, height / 45);
      pen.strokeStyle = COLORS.band;
      pen.stroke();
      drawJaws(xAt(LIVE), middle, unit, level, width, height);
    }

    function drawRoller(x, middle, unit, opening) {
      const radius = unit * 0.42;
      const y = middle - unit * (0.5 + opening * 0.85);
      pen.fillStyle = COLORS.post;
      pen.fillRect(x - 2, 0, 4, y);
      pen.fillStyle = COLORS.roller;
      pen.beginPath();
      pen.arc(x, y, radius, 0, Math.PI * 2);
      pen.fill();
    }

    function drawJaws(x, middle, unit, level, width, height) {
      const gap = unit * (0.14 + level * 1.05);
      const size = Math.max(6, width * JAW_WIDTH);
      pen.fillStyle = COLORS.jaw;
      pen.fillRect(x - size / 2, 0, size, middle - gap);
      pen.fillRect(x - size / 2, middle + gap, size, height);
    }

    return { draw };
  }

  /** Umriss eines einzelnen Tons als SVG-Pfad, Beginn links wie in einer Hüllkurve. */
  function ribbonPath(patch, { width, height, count = 260 }) {
    const heights = Studio.previewRibbon(patch, count, (count * STEP) / SPEED);
    const scale = height / 2.5 / AMPLITUDE;
    return Array.from(heights).reverse()
      .map((value, index) => `${index ? 'L' : 'M'}${((index / (count - 1)) * width).toFixed(1)} ${(height / 2 - value * scale).toFixed(1)}`)
      .join('');
  }

  /** Zwei Schwingungen einer Wellenform als SVG-Pfad. Rauschen wird gestreckt, sonst liefe es zu. */
  function wavePath(wave, width, height) {
    const { CURVES } = Studio.patchRules;
    const curve = wave === 'noise' ? (phase) => CURVES.noise(phase * 0.42) : CURVES[wave];
    const points = 240;
    return Array.from({ length: points + 1 }, (_, index) => {
      const phase = Math.min((index / points) * 2, 1.9999);
      return `${index ? 'L' : 'M'}${((index / points) * width).toFixed(2)} ${(height / 2 - curve(phase % 1) * height * 0.42).toFixed(2)}`;
    }).join('');
  }

  Object.assign(Studio, { createRibbonChart, ribbonPath, wavePath });
})();
