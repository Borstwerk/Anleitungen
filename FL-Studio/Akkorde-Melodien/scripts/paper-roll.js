/*
 * Die Papierrolle des Selbstspielklaviers als Textur: quer die Tonhöhe, längs die Zeit.
 * Unten beginnt Takt 1. Nach vier Takten schließt das Papier nahtlos an sich selbst an.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { EIGHTHS, LENGTH } = Studio.melody;

  const SIZE = 2048;
  const COLORS = {
    paper: '#f4e8cd', lane: 'rgba(43, 26, 38, 0.07)', line: 'rgba(43, 26, 38, 0.55)', beat: 'rgba(43, 26, 38, 0.16)', ink: '#2b1a26',
    major: '#e39a12', minor: '#3f83ab', diminished: '#cf5f74',
  };
  const TRACKS_ON_PAPER = ['chords', 'melody'];

  /**
   * @param {object} range Tastenbereich aus createKeyRange()
   * @param {number} margin Papierrand links und rechts, in weißen Tastenbreiten
   */
  function createPaperRoll(range, margin) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const pen = canvas.getContext('2d');
    const texture = Studio.kit.canvasTexture(canvas, 16);
    texture.wrapT = THREE.RepeatWrapping;

    const unit = SIZE / (range.whites + 2 * margin);
    const eighthHeight = SIZE / LENGTH;
    const yOf = (eighth) => SIZE - eighth * eighthHeight;
    const laneOf = ({ isBlack, center }) => {
      const width = unit * (isBlack ? 0.6 : 0.8);
      return { x: (margin + center) * unit - width / 2, width };
    };

    function drawGrid() {
      pen.fillStyle = COLORS.paper;
      pen.fillRect(0, 0, SIZE, SIZE);
      pen.fillStyle = COLORS.lane;
      range.keys.filter(({ isBlack }) => isBlack).forEach((key) => {
        const { x, width } = laneOf(key);
        pen.fillRect(x, 0, width, SIZE);
      });
      for (let eighth = 0; eighth < LENGTH; eighth += 2) {
        const isBarLine = eighth % EIGHTHS === 0;
        pen.fillStyle = isBarLine ? COLORS.line : COLORS.beat;
        // Die Linie von Takt 1 läge halb außerhalb, deshalb sitzen alle knapp über ihrer Zählzeit.
        pen.fillRect(0, yOf(eighth) - 5, SIZE, 5);
      }
    }

    /** Ein Streifen mit Schlitz, wie ein verstärktes Loch im Papier. */
    function drawNote({ note, start, length, track, quality }) {
      const key = range.keys.find((entry) => entry.note === note);
      if (!key) return;
      const { x, width } = laneOf(key);
      const top = yOf(start + length);
      const height = length * eighthHeight - 6;
      const inset = width * 0.35;
      pen.fillStyle = track === 'melody' ? COLORS.ink : COLORS[quality];
      pen.beginPath();
      pen.roundRect(x, top, width, height, width / 2);
      pen.fill();
      pen.fillStyle = track === 'melody' ? COLORS.paper : COLORS.ink;
      pen.beginPath();
      pen.roundRect(x + inset, top + inset, width - 2 * inset, height - 2 * inset, width / 2);
      pen.fill();
    }

    function drawSymbol({ symbol }, bar) {
      pen.fillStyle = COLORS.ink;
      pen.font = '850 84px Anybody, sans-serif';
      pen.fillText(symbol, 22, yOf(bar * EIGHTHS) - 26);
    }

    function draw(roll, chords) {
      drawGrid();
      chords.forEach(drawSymbol);
      roll.filter(({ track }) => TRACKS_ON_PAPER.includes(track)).forEach(drawNote);
      texture.needsUpdate = true;
    }

    /** Schiebt das Papier so, dass `eighth` an der Unterkante der Textur liegt. */
    function setPosition(eighth) {
      texture.offset.y = eighth / LENGTH;
    }

    return { texture, draw, setPosition };
  }

  Studio.createPaperRoll = createPaperRoll;
})();
