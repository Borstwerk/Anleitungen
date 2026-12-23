/* Inhalt des Bildschirms auf der Maschine, gezeichnet auf ein eigenes Canvas. */
(() => {
  'use strict';

  const WIDTH = 1160;
  const HEIGHT = 500;
  const INK = '#ffc44d';
  const DIM = 'rgba(255, 196, 77, 0.24)';
  const SCREEN = '#1a0f14';
  const MARGIN = 48;

  function createMachineDisplay() {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const pen = canvas.getContext('2d');
    const samples = new Uint8Array(1024);

    /** Verkleinert die Schrift, bis der Text in die Breite passt. */
    function fitText(text, x, y, size, maxWidth) {
      let fontSize = size;
      do {
        pen.font = `700 ${fontSize}px Anybody, sans-serif`;
        fontSize -= 4;
      } while (pen.measureText(text).width > maxWidth && fontSize > 28);
      pen.fillText(text, x, y);
    }

    function drawSteps(step) {
      const gap = 10;
      const width = (WIDTH - 2 * MARGIN - 15 * gap) / 16;
      for (let index = 0; index < 16; index++) {
        const isOn = index === step;
        pen.fillStyle = isOn ? INK : DIM;
        const height = index % 4 === 0 ? 26 : 16;
        pen.fillRect(MARGIN + index * (width + gap), HEIGHT - MARGIN - height, width, height);
      }
    }

    function drawWave(analyser) {
      analyser.getByteTimeDomainData(samples);
      pen.strokeStyle = INK;
      pen.lineWidth = 5;
      pen.lineJoin = 'round';
      pen.beginPath();
      const count = 120;
      for (let i = 0; i <= count; i++) {
        const x = MARGIN + (i / count) * (WIDTH - 2 * MARGIN);
        const y = 330 + ((samples[i * 8] ?? 128) - 128) * 0.62;
        if (i) pen.lineTo(x, y); else pen.moveTo(x, y);
      }
      pen.stroke();
    }

    /** @param {{ number: string, title: string, detail: string, step: number, analyser?: AnalyserNode }} view */
    function draw({ number, title, detail, step, analyser }) {
      clear();
      pen.fillStyle = INK;
      pen.textBaseline = 'alphabetic';
      pen.font = '800 170px Anybody, sans-serif';
      pen.fillText(number, MARGIN - 6, 186);
      const textLeft = MARGIN + 250;
      fitText(title, textLeft, 122, 92, WIDTH - textLeft - MARGIN);
      pen.font = '500 54px "Schibsted Grotesk", sans-serif';
      pen.fillText(detail, textLeft, 194);
      if (analyser) drawWave(analyser);
      drawSteps(step);
    }

    /** Bildschirm ohne Strom. */
    function clear() {
      pen.fillStyle = SCREEN;
      pen.fillRect(0, 0, WIDTH, HEIGHT);
    }

    return { canvas, draw, clear };
  }

  window.Studio.createMachineDisplay = createMachineDisplay;
})();
