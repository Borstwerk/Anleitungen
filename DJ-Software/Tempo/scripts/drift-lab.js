/* Wie lange hält das? Zwei Kämme aus Schlägen zeigen, wann ein kleiner Tempounterschied hörbar wird. */
(() => {
  'use strict';

  const TEMPO = 124;
  const STUMBLE = 0.25; // Schläge
  const COLORS = { back: '#2b1a26', a: '#f0ac1c', b: '#f08aa6' };
  /** Grenze des Versatzes in Schlägen und Farbe dazwischen */
  const LEVELS = [[0.07, '#a9d6bf'], [STUMBLE, '#e9ab22'], [Infinity, '#ee6a34']];
  const BEAT_WIDTH = 9; // Pixel

  const format = (value, digits) => value.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

  /** @param {{ canvas, difference, output, result }} elements */
  function createDriftLab({ canvas, difference, output, result }) {
    const pen = canvas.getContext('2d');

    function draw() {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width) return;
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.fillStyle = COLORS.back;
      pen.fillRect(0, 0, width, height);
      const band = height * 0.16;
      const tooth = (height - band) / 2 - 14;
      const faster = 1 + difference.valueAsNumber / TEMPO;
      for (let beat = 0; beat * BEAT_WIDTH < width; beat++) {
        const x = beat * BEAT_WIDTH;
        const drift = Math.abs(beat * (faster - 1)) % 1;
        const distance = Math.min(drift, 1 - drift);
        pen.fillStyle = LEVELS.find(([limit]) => distance <= limit)[1];
        pen.fillRect(x, (height - band) / 2, BEAT_WIDTH + 0.5, band);
        pen.fillStyle = COLORS.a;
        pen.fillRect(x, 10, beat % 4 ? 2 : 4, tooth);
      }
      pen.fillStyle = COLORS.b;
      for (let beat = 0; (beat * BEAT_WIDTH) / faster < width; beat++) {
        pen.fillRect((beat * BEAT_WIDTH) / faster, height - 10 - tooth, beat % 4 ? 2 : 4, tooth);
      }
    }

    function describe(value) {
      if (!value) return 'Gleiches Tempo: Der Abstand bleibt, wie er ist. Zusammen sind sie aber nur, wenn du sie auch zusammen startest.';
      const seconds = (STUMBLE / value) * 60;
      const time = seconds >= 90 ? `${format(seconds / 60, 1)} Minuten` : `${format(seconds, seconds < 10 ? 1 : 0)} Sekunden`;
      return `Nach ${time} liegen die Bassdrums einen Viertelschlag auseinander, und es stolpert deutlich.${seconds >= 60 ? ' Für einen Übergang reicht das locker.' : ''}`;
    }

    function show() {
      const value = difference.valueAsNumber;
      output.textContent = `${format(value, 1)} BPM`;
      difference.setAttribute('aria-valuetext', output.textContent);
      result.textContent = describe(value);
      draw();
    }

    difference.addEventListener('input', show);
    new ResizeObserver(draw).observe(canvas);
    show();
  }

  window.Studio.createDriftLab = createDriftLab;
})();
