/* Die flache Ansicht: beide Spiegel von vorn. Die Figur wird erst glatt gezeichnet und dann Zeile für Zeile verbogen. */
(() => {
  'use strict';

  const { tracks } = window.Studio;

  const SIZE = { width: 1536, height: 640 };
  const SHEET = { width: 420, height: 470, foot: 450, body: 330 }; // Vorlage der Figur, `body` ist ihre Höhe
  const ROW = 3;
  const COLORS = { wood: '#3a2233', ink: '#2b1a26', light: '#fff6e3', glass: '#cfe9ec', dark: '#39424c', bulb: '#fff0c8', one: '#ff8a5c', off: '#6b4a3c' };
  const FULL_TURN = Math.PI * 2;
  const MIRRORS = {
    a: { left: 24, top: 74, width: 980, height: 520, stand: 0.25, scale: 1.25, hasHat: true },
    b: { left: 1060, top: 154, width: 452, height: 440, stand: 0.5, scale: 1, hasHat: false },
  };

  function createSheet(width, height) {
    const canvas = document.createElement('canvas');
    Object.assign(canvas, { width, height });
    return { canvas, pen: canvas.getContext('2d') };
  }

  function createFlatMirror() {
    const { canvas, pen } = createSheet(SIZE.width, SIZE.height);
    const sheet = createSheet(SHEET.width, SHEET.height);
    const coarse = createSheet(SHEET.width, SHEET.height);

    /* ---------- Figur ---------- */

    function ellipse(target, x, y, radiusX, radiusY, fill) {
      target.fillStyle = fill;
      target.beginPath();
      target.ellipse(x, y, radiusX, radiusY, 0, 0, FULL_TURN);
      target.fill();
    }

    function drawFigure(color, beat, hasHat) {
      const { pen: ink } = sheet;
      const x = SHEET.width / 2;
      const hop = Math.abs(Math.sin(beat * Math.PI)) * 26;
      const y = SHEET.foot - 150 - hop;
      const wave = 0.35 * Math.sin(beat * Math.PI);
      ink.clearRect(0, 0, SHEET.width, SHEET.height);
      ink.lineCap = 'round';
      [-1, 1].forEach((side) => {
        const angle = 0.5 + wave * side;
        ink.strokeStyle = color;
        ink.lineWidth = 26;
        ink.beginPath();
        ink.moveTo(x + side * 82, y + 8);
        ink.lineTo(x + side * (82 + 88 * Math.cos(angle)), y + 8 + 88 * Math.sin(angle));
        ink.stroke();
      });
      ellipse(ink, x, y, 100, 148, color);
      if (hasHat) {
        ellipse(ink, x, y - 128, 74, 36, COLORS.wood);
        ellipse(ink, x, y - 112, 92, 13, COLORS.wood);
      } else {
        ellipse(ink, x, y - 128, 70, 44, COLORS.wood);
        ellipse(ink, x, y - 176, 20, 20, COLORS.light);
      }
      [-34, 34].forEach((eye) => {
        ellipse(ink, x + eye, y - 58, 22, 22, COLORS.light);
        ellipse(ink, x + eye, y - 54, 11, 11, COLORS.ink);
      });
    }

    /** Grobe Klötze: verkleinern und ohne Glättung wieder vergrößern. */
    function coarsen(strength) {
      if (strength < 0.02) return sheet.canvas;
      const width = Math.round(SHEET.width / (1 + strength * 26));
      const height = Math.round((SHEET.height * width) / SHEET.width);
      const { pen: ink } = coarse;
      ink.clearRect(0, 0, SHEET.width, SHEET.height);
      ink.drawImage(sheet.canvas, 0, 0, width, height);
      ink.imageSmoothingEnabled = false;
      ink.globalCompositeOperation = 'copy';
      ink.drawImage(coarse.canvas, 0, 0, width, height, 0, 0, SHEET.width, SHEET.height);
      ink.globalCompositeOperation = 'source-over';
      return coarse.canvas;
    }

    /** Ob eine Höhe (0 Fuß, 1 Scheitel) von Gate oder Filter weggeschnitten ist. */
    function isCut(height, { gate, low, high }) {
      const stripe = (((height * 9) % 1) + 1) % 1;
      return stripe < gate * 0.55
        || (high > 0.02 && height > 1.25 - high * 0.95 + stripe * 0.14)
        || (low > 0.02 && height < -0.15 + low * 0.9 - stripe * 0.14);
    }

    /** Zeichnet die Figur Zeile für Zeile in den Spiegel. `x` und `y` sind der Platz ihrer Füße. */
    function reflect(reflection, { x, y, scale, turn = 0, lean = 0 }) {
      if (scale < 0.02) return;
      const source = coarsen(reflection.crusher);
      const { phase, flanger, phaser } = reflection;
      pen.save();
      pen.translate(x, y);
      pen.rotate(lean);
      for (let row = 0; row < SHEET.height; row += ROW) {
        const height = (SHEET.foot - row) / SHEET.body;
        if (isCut(height, reflection)) continue;
        const width = (1 + 0.45 * flanger * Math.sin(phase + height * 3)) * Math.cos(turn + phaser * 1.9 * Math.sin(phase * 2 + height * 2.6));
        const shift = 0.17 * flanger * Math.sin(phase * 2 + height * 8) * SHEET.body;
        const half = (SHEET.width / 2) * width;
        pen.save();
        pen.scale(width < 0 ? -scale : scale, scale);
        pen.drawImage(source, 0, row, SHEET.width, ROW, (width < 0 ? -shift : shift) - Math.abs(half), row - SHEET.foot, Math.abs(half) * 2, ROW + 0.8);
        pen.restore();
      }
      pen.restore();
    }

    /* ---------- Spiegel ---------- */

    function drawFrame(name, { left, top, width, height }, reflection, isAlive) {
      pen.fillStyle = COLORS.wood;
      pen.beginPath();
      pen.roundRect(left - 22, top - 60, width + 44, height + 104, 20);
      pen.fill();
      pen.fillStyle = tracks[name].color;
      pen.fillRect(left - 6, top - 6, width + 12, height + 12);
      pen.fillStyle = isAlive ? COLORS.glass : COLORS.dark;
      pen.fillRect(left, top, width, height);
      const active = reflection.isRunning ? Math.floor(reflection.beat) % 4 : -1;
      for (let index = 0; index < 4; index++) {
        const color = index !== active ? COLORS.off : (index ? COLORS.bulb : COLORS.one);
        ellipse(pen, left + width / 2 + (index - 1.5) * 54, top - 32, index ? 14 : 18, index ? 14 : 18, color);
      }
      pen.fillStyle = COLORS.light;
      pen.font = '850 34px Anybody, sans-serif';
      pen.fillText(name.toUpperCase(), left + 6, top - 20);
    }

    function drawMirror(name, reflection) {
      const mirror = MIRRORS[name];
      const { left, top, width, height, stand, scale, hasHat } = mirror;
      const { echoes, hall, size, shift, spin, fall } = reflection;
      const isAlive = reflection.isRunning || hall > 0.05 || echoes.some((echo) => echo.size > 0.05);
      drawFrame(name, mirror, reflection, isAlive);
      if (!isAlive) return;
      pen.save();
      pen.beginPath();
      pen.rect(left, top, width, height);
      pen.clip();
      const x = left + width * stand;
      const y = top + height - 26;
      const color = tracks[name].color;
      const body = SHEET.body * scale;
      for (let ring = 2; ring >= 0 && hall > 0.01; ring--) {
        const grow = 1.1 + ring * 0.42 + 0.08 * Math.sin(reflection.beat * Math.PI + ring);
        pen.globalAlpha = hall * (0.34 - ring * 0.08);
        ellipse(pen, x, y - body * 0.45, body * 0.36 * grow, body * 0.5 * grow, color);
      }
      pen.globalAlpha = 1;
      for (let index = echoes.length - 1; index >= 0 && name === 'a'; index--) {
        if (echoes[index].size < 0.03) continue;
        const share = ((index + 1) / (echoes.length + 0.35)) ** 0.8;
        drawFigure(color, echoes[index].beat, hasHat);
        reflect(reflection, { x: x + width * (1 - stand) * share, y: y - 8 * (index + 1), scale: scale * echoes[index].size * (1 - 0.1 * index) });
      }
      drawFigure(color, reflection.beat, hasHat);
      reflect(reflection, { x: x + shift * body, y, scale: scale * size * (1 - 0.85 * spin), turn: -spin * Math.PI * 6, lean: fall * 1.35 });
      pen.restore();
    }

    /** @param {Record<'a' | 'b', object>} reflections Stand aus reflection.js */
    function draw(reflections) {
      pen.clearRect(0, 0, SIZE.width, SIZE.height);
      Object.keys(MIRRORS).forEach((name) => drawMirror(name, reflections[name]));
    }

    return { canvas, draw };
  }

  window.Studio.createFlatMirror = createFlatMirror;
})();
