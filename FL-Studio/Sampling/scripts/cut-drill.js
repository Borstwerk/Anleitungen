/* Schnittübung: das Messer an einer Snare ansetzen, sehen und hören, was zu früh und zu spät bedeutet. */
(() => {
  'use strict';

  const { drillStart } = window.Studio;
  const { RATE } = window.Studio.singer;

  const SPAN = { before: 0.09, after: 0.16 }; // Sekunden links und rechts vom Schlag
  const EARLY = -0.012;
  const LATE = 0.002;
  const COLORS = { wave: '#8fbcd6', lost: '#6b5262', knife: '#e9ab22' };

  const VERDICTS = [
    { until: EARLY, text: (ms) => `${-ms} ms zu früh. Vorn klebt ein Stück Stille oder der Rest vom Klang davor, und der Schlag kommt später als die Kick. Das klingt schleppend.` },
    { until: LATE, text: () => 'Sitzt. Der Schlag beginnt direkt hinter dem Messer.' },
    { until: Infinity, text: (ms) => `${ms} ms zu spät. Der Anschlag liegt noch auf der anderen Scheibe. Übrig bleibt ein weiches Rauschen, oft mit einem Knacks.` },
  ];

  /** @param {{ canvas, slider, output, verdict }} nodes */
  function createCutDrill({ canvas, slider, output, verdict }, onChange) {
    let recording = null;
    const pen = canvas.getContext('2d');

    /** Sekunden, negativ ist zu früh. */
    const readOffset = () => Number(slider.value) / 1000;

    function draw() {
      const { width, height } = canvas;
      const toX = (seconds) => ((seconds + SPAN.before) / (SPAN.before + SPAN.after)) * width;
      const offset = readOffset();
      pen.clearRect(0, 0, width, height);
      const hit = drillStart(recording);
      for (let x = 0; x < width; x += 2) {
        const seconds = (x / width) * (SPAN.before + SPAN.after) - SPAN.before;
        const from = hit + Math.round(seconds * RATE);
        const part = recording.samples.subarray(from, from + Math.ceil(((SPAN.before + SPAN.after) / width) * 2 * RATE));
        const low = Math.min(...part);
        const high = Math.max(...part);
        pen.fillStyle = seconds < offset ? COLORS.lost : COLORS.wave;
        pen.fillRect(x, height / 2 - high * height * 0.48, 2, Math.max((high - low) * height * 0.48, 2));
      }
      pen.fillStyle = COLORS.knife;
      pen.fillRect(toX(offset) - 2, 0, 4, height);
    }

    function render() {
      const milliseconds = Number(slider.value);
      output.textContent = `${milliseconds > 0 ? '+' : ''}${milliseconds} ms`.replace('-', '−');
      verdict.textContent = VERDICTS.find(({ until }) => milliseconds / 1000 <= until).text(milliseconds);
      if (recording) draw();
    }

    slider.addEventListener('input', () => { render(); onChange(); });
    render();

    return {
      readOffset,
      setRecording(next) { recording = next; render(); },
    };
  }

  window.Studio.createCutDrill = createCutDrill;
})();
