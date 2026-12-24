/*
 * Der Bildschirm des Pults: zwei Wellenformen, die unter einer festen Marke durchlaufen.
 * Unten in der Welle liegt die Farbe des Decks (Tiefen), darüber heller die Mitten und Höhen.
 */
(() => {
  'use strict';

  const { trackGrid } = window.Studio;

  const SIZE = { width: 1536, height: 272 };
  const BEATS_VISIBLE = 20;
  const COLUMN = 3; // Pixel
  const LANE_GAP = 10;
  const COLORS = { back: '#170c13', ink: '#f0e2c4', dim: '#6d5162', head: '#ffffff', mid: '#c9b39b', loop: 'rgba(169, 214, 191, 0.32)' };

  function createWaveScreen() {
    const canvas = document.createElement('canvas');
    Object.assign(canvas, SIZE);
    const pen = canvas.getContext('2d');
    const laneHeight = (SIZE.height - LANE_GAP) / 2;
    const pixelsPerBeat = SIZE.width / BEATS_VISIBLE;

    function drawBars(wave, beat, center, color) {
      const { columnsPerBeat } = wave;
      const count = wave.low.length;
      const reach = laneHeight / 2 - 8;
      [['low', color, 1], ['mid', COLORS.mid, 0.62], ['high', COLORS.ink, 0.36]].forEach(([band, fill, size]) => {
        pen.fillStyle = fill;
        pen.beginPath();
        for (let x = 0; x < SIZE.width; x += COLUMN) {
          // An festen Spalten der Aufnahme ausrichten, sonst flimmert die Welle beim Laufen.
          const column = Math.floor((beat + (x - SIZE.width / 2) / pixelsPerBeat) * columnsPerBeat);
          const height = wave[band][((column % count) + count) % count] * reach * size;
          if (height > 0.6) pen.rect(x, center - height, COLUMN - 0.6, height * 2);
        }
        pen.fill();
      });
    }

    function drawGrid(beat, top) {
      const first = Math.ceil(beat - BEATS_VISIBLE / 2);
      for (let mark = first; mark <= beat + BEATS_VISIBLE / 2; mark++) {
        const x = SIZE.width / 2 + (mark - beat) * pixelsPerBeat;
        const isBar = mark % trackGrid.BEATS_PER_BAR === 0;
        const isPhrase = mark % trackGrid.PHRASE_BEATS === 0;
        pen.fillStyle = isPhrase ? COLORS.ink : COLORS.dim;
        const height = isPhrase ? laneHeight : (isBar ? 16 : 7);
        pen.fillRect(x - 1, top, isPhrase ? 3 : 2, height);
        if (!isPhrase && isBar) pen.fillRect(x - 1, top + laneHeight - height, 2, height);
      }
    }

    function drawLane({ name, track, beat, tempo, region, isAudible }, index) {
      const top = index * (laneHeight + LANE_GAP);
      pen.save();
      pen.beginPath();
      pen.rect(0, top, SIZE.width, laneHeight);
      pen.clip();
      pen.fillStyle = COLORS.back;
      pen.fillRect(0, top, SIZE.width, laneHeight);
      drawGrid(beat, top);
      if (region) {
        const start = SIZE.width / 2 + (region.start - beat) * pixelsPerBeat;
        pen.fillStyle = COLORS.loop;
        pen.fillRect(start, top, (region.end - region.start) * pixelsPerBeat, laneHeight);
      }
      pen.globalAlpha = isAudible ? 1 : 0.45;
      drawBars(track.wave, beat, top + laneHeight / 2, track.color);
      pen.globalAlpha = 1;
      drawLabel(`${name.toUpperCase()}  ${track.name}`, 12, 'left', top, track.color);
      drawLabel(`${tempo.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} BPM  ${track.code}`, SIZE.width - 12, 'right', top, track.color);
      pen.restore();
    }

    function drawLabel(text, x, align, top, color) {
      pen.font = '800 30px Anybody, sans-serif';
      pen.textAlign = align;
      const width = pen.measureText(text).width + 20;
      pen.fillStyle = color;
      pen.fillRect(align === 'left' ? 0 : SIZE.width - width - 4, top, width + 4, 38);
      pen.fillStyle = COLORS.back;
      pen.fillText(text, x, top + 29);
    }

    /** @param {{ name, track, beat, tempo, region, isAudible }[]} decks */
    function draw(decks) {
      pen.fillStyle = '#2b1a26';
      pen.fillRect(0, 0, SIZE.width, SIZE.height);
      decks.forEach(drawLane);
      pen.fillStyle = COLORS.head;
      pen.fillRect(SIZE.width / 2 - 2, 0, 4, SIZE.height);
    }

    return { canvas, draw, aspect: SIZE.width / SIZE.height };
  }

  window.Studio.createWaveScreen = createWaveScreen;
})();
