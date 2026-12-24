/*
 * Das Schaubild einer Fahrt: oben Zug A, unten Zug B, dazwischen, wer den Bass hat.
 * Je lauter ein Song, desto weiter reicht seine Fläche in die Mitte.
 */
(() => {
  'use strict';

  const { PART_NAMES, PART_BEATS } = window.Studio;

  const COLORS = { back: '#2b1a26', line: '#5a4152', ink: '#f0e2c4', dark: '#2b1a26', a: '#f0ac1c', b: '#f08aa6', both: '#ee6a34' };
  const HAS_BASS = 0.3;
  const STRIP = 30;
  const BASS = 26;
  const GAP = 8;
  const LEAST_PARTS = 2;
  const NEAR_EDGE = 2; // Schläge

  /** Schläge seit dem letzten Wagenanfang. Knapp davor zählt schon zum neuen Wagen und ist negativ. */
  function sinceEdge(beat) {
    const since = beat % PART_BEATS;
    return since > PART_BEATS - NEAR_EDGE ? since - PART_BEATS : since;
  }

  function createTripChart(canvas) {
    const pen = canvas.getContext('2d');
    let ride = null;

    function draw() {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !ride) return;
      const ratio = Math.min(window.devicePixelRatio, 2);
      Object.assign(canvas, { width: width * ratio, height: height * ratio });
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.fillStyle = COLORS.back;
      pen.fillRect(0, 0, width, height);

      // Die Achse beginnt mit dem Wagen von A, in dem B gestartet ist.
      const first = ride.startBeat - sinceEdge(ride.startBeat);
      const parts = Math.max(LEAST_PARTS, Math.ceil((ride.startBeat + ride.elapsed - first) / PART_BEATS - 0.1));
      const toX = (beat) => ((beat - first) / (parts * PART_BEATS)) * width;
      const middle = height / 2;
      const reach = middle - STRIP - BASS / 2 - 2 * GAP;

      for (let part = 0; part <= parts; part++) {
        const x = toX(first + part * PART_BEATS);
        pen.fillStyle = COLORS.line;
        pen.fillRect(x - 1, 0, 2, height);
        drawWagon(x, 0, toX(first + (part + 1) * PART_BEATS) - x, first / PART_BEATS + part, COLORS.a);
      }
      const startB = ride.startBeat - sinceEdge(ride.startBeat + ride.offset);
      for (let part = 0; part <= parts; part++) {
        const x = toX(startB + part * PART_BEATS);
        drawWagon(x, height - STRIP, toX(startB + (part + 1) * PART_BEATS) - x, part, COLORS.b);
      }
      drawLevel('a', STRIP + GAP, reach, toX);
      drawLevel('b', height - STRIP - GAP, -reach, toX);
      drawBass(middle - BASS / 2, toX);
    }

    function drawWagon(x, y, width, part, color) {
      pen.fillStyle = color;
      pen.fillRect(x + 2, y, width - 4, STRIP);
      pen.fillStyle = COLORS.dark;
      pen.font = '800 15px Anybody, sans-serif';
      pen.textAlign = 'left';
      if (width > 80) pen.fillText(PART_NAMES[((part % 4) + 4) % 4], x + 12, y + 20);
    }

    function drawLevel(name, base, reach, toX) {
      const { samples, startBeat } = ride;
      pen.fillStyle = COLORS[name];
      pen.beginPath();
      pen.moveTo(toX(startBeat + samples[0].beat), base);
      samples.forEach(({ beat, levels }) => pen.lineTo(toX(startBeat + beat), base + Math.sqrt(levels[name]) * reach));
      pen.lineTo(toX(startBeat + samples.at(-1).beat), base);
      pen.fill();
    }

    function drawBass(top, toX) {
      const { samples, startBeat } = ride;
      samples.slice(1).forEach(({ beat }, index) => {
        const { bass } = samples[index]; // gilt bis zum nächsten Messpunkt
        const [hasA, hasB] = [bass.a > HAS_BASS, bass.b > HAS_BASS];
        if (!hasA && !hasB) return;
        const x = toX(startBeat + samples[index].beat);
        pen.fillStyle = hasA && hasB ? COLORS.both : (hasA ? COLORS.a : COLORS.b);
        pen.fillRect(x, top, toX(startBeat + beat) - x + 0.6, BASS);
      });
      pen.fillStyle = COLORS.dark;
      pen.font = '800 14px Anybody, sans-serif';
      pen.textAlign = 'left';
      const { bass } = samples[Math.min(4, samples.length - 1)];
      if (bass.a > HAS_BASS || bass.b > HAS_BASS) pen.fillText('Bass', toX(startBeat) + 12, top + 18);
    }

    new ResizeObserver(draw).observe(canvas);
    document.fonts?.ready.then(draw);

    return { show(next) { if (next !== ride) { ride = next; draw(); } } };
  }

  window.Studio.createTripChart = createTripChart;
})();
