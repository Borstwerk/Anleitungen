/* Bedruckt die Blätter der Tafel. Lange Namen stehen in zwei Zeilen, je eine auf der oberen und der unteren Hälfte. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { printText } = Studio.kit;

  const RESOLUTION = 130; // Bildpunkte je Einheit
  const KEPT = 90; // so viele Drucke bleiben im Speicher, sichtbar sind höchstens 28
  const PAPER = '#1b0f18';
  const MARGIN = 0.2;
  const LONG = 26; // ab so vielen Zeichen zwei Zeilen

  /** Teilt am Leerzeichen, das der Mitte am nächsten liegt. */
  function splitLines(text) {
    if (text.length < LONG) return [text];
    const middle = text.length / 2;
    const gaps = [...text.matchAll(/ /g)].map(({ index }) => index);
    if (!gaps.length) return [text];
    const gap = gaps.reduce((best, index) => (Math.abs(index - middle) < Math.abs(best - middle) ? index : best));
    return [text.slice(0, gap), text.slice(gap + 1)];
  }

  function createFlapPrinter() {
    const prints = new Map(); // der älteste zuerst

    function draw(text, color, width, height) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * RESOLUTION);
      canvas.height = Math.round(height * RESOLUTION);
      const pen = canvas.getContext('2d');
      pen.fillStyle = PAPER;
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.scale(RESOLUTION, RESOLUTION);
      pen.fillStyle = color;
      const lines = splitLines(text);
      const maxWidth = width - 2 * MARGIN;
      if (lines.length === 1) printText(pen, text, MARGIN, height * 0.71, height * 0.62, { maxWidth, weight: '750 condensed' });
      else lines.forEach((line, index) => printText(pen, line, MARGIN, height * (0.4 + index * 0.47), height * 0.39, { maxWidth, weight: '650 semi-condensed' }));
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      return texture;
    }

    /** @returns {THREE.CanvasTexture} */
    return function print(text, color, width, height) {
      const key = [text, color, width, height].join('|');
      const texture = prints.get(key) ?? draw(text, color, width, height);
      prints.delete(key);
      prints.set(key, texture);
      if (prints.size > KEPT) {
        const [[oldest, unused]] = prints;
        unused.dispose();
        prints.delete(oldest);
      }
      return texture;
    };
  }

  Object.assign(Studio, { createFlapPrinter, splitLines });
})();
