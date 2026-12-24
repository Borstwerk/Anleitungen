/* Die Anzeigetafel: beide Wellenformen untereinander, dazwischen der Abstand der Schläge. So ähnlich zeigen es auch DJ-Programme. */
(() => {
  'use strict';

  const { LOOP } = window.Studio;

  const SIZE = { width: 1536, height: 360 };
  const LANE = 140;
  const STRIP = { top: 146, height: 68 };
  const BEATS_VISIBLE = 9;
  const COLUMNS_PER_BEAT = 40;
  const BAR = 4;
  const COLORS = {
    back: '#170c13', frame: '#2b1a26', ink: '#f0e2c4', dim: '#7d6072', head: '#ffffff', a: '#f0ac1c', b: '#f08aa6', good: '#a9d6bf', bad: '#ee6a34',
  };

  const toBpm = (tempo) => `${tempo.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} BPM`;

  /** Höchster Ausschlag je Spalte, von 0 bis 1. */
  function measurePeaks([samples]) {
    const count = LOOP.beats * COLUMNS_PER_BEAT;
    const size = samples.length / count;
    const peaks = Array.from({ length: count }, (_, column) => {
      let peak = 0;
      for (let i = Math.floor(column * size); i < (column + 1) * size; i++) peak = Math.max(peak, Math.abs(samples[i] ?? 0));
      return peak;
    });
    const highest = Math.max(...peaks);
    return peaks.map((peak) => peak / highest);
  }

  function createPhaseBoard() {
    const canvas = document.createElement('canvas');
    Object.assign(canvas, SIZE);
    const pen = canvas.getContext('2d');
    const pixelsPerBeat = SIZE.width / BEATS_VISIBLE;
    const center = SIZE.width / 2;
    const measured = new WeakMap(); // Kanäle → Spitzen
    const peaksOf = (channels) => {
      if (!measured.has(channels)) measured.set(channels, measurePeaks(channels));
      return measured.get(channels);
    };

    function drawWave(channels, beat, middle, color) {
      const peaks = peaksOf(channels);
      const width = pixelsPerBeat / COLUMNS_PER_BEAT;
      const first = Math.floor((beat - BEATS_VISIBLE / 2) * COLUMNS_PER_BEAT);
      pen.fillStyle = color;
      for (let column = first; column <= first + BEATS_VISIBLE * COLUMNS_PER_BEAT + 1; column++) {
        const height = peaks[((column % peaks.length) + peaks.length) % peaks.length] ** 1.5 * (LANE / 2 - 12);
        pen.fillRect(center + (column / COLUMNS_PER_BEAT - beat) * pixelsPerBeat, middle - height, width - 1, height * 2);
      }
    }

    /** Striche des Rasters mit der Zählung im Takt. */
    function drawGrid(beat, top) {
      for (let mark = Math.ceil(beat - BEATS_VISIBLE / 2); mark <= beat + BEATS_VISIBLE / 2; mark++) {
        const count = (((mark % BAR) + BAR) % BAR) + 1;
        const x = center + (mark - beat) * pixelsPerBeat;
        pen.fillStyle = count === 1 ? COLORS.ink : COLORS.dim;
        pen.fillRect(x - (count === 1 ? 4 : 1.5), top, count === 1 ? 8 : 3, LANE);
        pen.font = '800 34px Anybody, sans-serif';
        pen.textAlign = 'left';
        pen.fillText(count, x + 12, top + LANE - 12);
      }
    }

    /** `channels` und `tempo` sind `null`, solange sie fehlen oder geheim sind. */
    function drawLane({ name, title, channels, beat, gridShift, tempo }, top) {
      pen.save();
      pen.beginPath();
      pen.rect(0, top, SIZE.width, LANE);
      pen.clip();
      pen.fillStyle = COLORS.back;
      pen.fillRect(0, top, SIZE.width, LANE);
      if (channels) {
        drawGrid(beat - gridShift, top);
        drawWave(channels, beat, top + LANE / 2, COLORS[name]);
      }
      drawLabel(`${name.toUpperCase()}  ${title}`, 'left', top, COLORS[name]);
      drawLabel(tempo === null ? '? BPM' : toBpm(tempo), 'right', top, COLORS[name]);
      pen.restore();
    }

    function drawLabel(text, align, top, color) {
      pen.font = '800 34px Anybody, sans-serif';
      pen.textAlign = align;
      const width = pen.measureText(text).width + 28;
      pen.fillStyle = color;
      pen.fillRect(align === 'left' ? 0 : SIZE.width - width, top, width, 44);
      pen.fillStyle = COLORS.back;
      pen.fillText(text, align === 'left' ? 14 : SIZE.width - 14, top + 34);
    }

    /** Abstand als Klotz: in der Mitte heißt gleichzeitig. `null` verrät nichts. */
    function drawPhase(phase, isGood) {
      const { top, height } = STRIP;
      pen.fillStyle = COLORS.frame;
      pen.fillRect(0, top, SIZE.width, height);
      pen.font = '700 30px Anybody, sans-serif';
      pen.textAlign = 'center';
      pen.fillStyle = COLORS.ink;
      if (phase === null) {
        pen.fillText('Hör hin', center, top + 44);
        return;
      }
      pen.fillText('B zu spät', 110, top + 44);
      pen.fillText('B zu früh', SIZE.width - 110, top + 44);
      pen.fillStyle = COLORS.dim;
      pen.fillRect(center - 480, top + height / 2 - 3, 960, 6);
      pen.fillStyle = isGood ? COLORS.good : COLORS.bad;
      pen.fillRect(center + phase * 880 - 40, top + 10, 80, height - 20);
    }

    function drawPlayhead(from, to) {
      pen.fillStyle = COLORS.head;
      pen.fillRect(center - 2, from, 4, to - from);
    }

    /** @param {{ lanes: object[], phase: number | null, isGood: boolean }} view */
    function draw({ lanes, phase, isGood }) {
      pen.fillStyle = COLORS.frame;
      pen.fillRect(0, 0, SIZE.width, SIZE.height);
      drawLane(lanes[0], 0);
      drawLane(lanes[1], SIZE.height - LANE);
      drawPhase(phase, isGood);
      drawPlayhead(0, STRIP.top);
      drawPlayhead(STRIP.top + STRIP.height, SIZE.height);
      if (phase !== null) drawPlayhead(STRIP.top, STRIP.top + STRIP.height); // sonst steht dort Text
    }

    return { canvas, draw, aspect: SIZE.width / SIZE.height };
  }

  window.Studio.createPhaseBoard = createPhaseBoard;
})();
