/*
 * Die Platine als Karte: jede gemeinsame Datei ein Chip, Fläche = Zeilen.
 * Gezählt am 23.12.2026 mit `wc -l shared/scripts/*.js`.
 */
(() => {
  'use strict';

  const COUNTED = '23.12.2026';
  const ROWS = 4;
  const GAP = 0.2;

  const kinds = {
    sound: { label: 'Klang', color: '#ee6a34' },
    picture: { label: 'Bild', color: '#8fbcd6' },
    control: { label: 'Bedienung', color: '#f0e2c4' },
    course: { label: 'Lernpfad', color: '#efa3a6' },
  };

  /** [Datei, Zeilen, Aufgabe] */
  const files = [
    ['audio-file', 22, 'sound'],
    ['backing', 34, 'sound'],
    ['button-grid', 58, 'control'],
    ['chips', 25, 'control'],
    ['clock', 84, 'sound'],
    ['course', 85, 'course'],
    ['dentures', 84, 'picture'],
    ['flat-dentures', 34, 'picture'],
    ['key-range', 25, 'control'],
    ['keyboard', 97, 'control'],
    ['learning-path', 96, 'course'],
    ['loop-player', 66, 'sound'],
    ['machine-display', 80, 'picture'],
    ['machine-keys', 41, 'picture'],
    ['machine-layout', 46, 'picture'],
    ['machine-parts', 169, 'picture'],
    ['orbit', 91, 'picture'],
    ['patch', 119, 'sound'],
    ['progress', 41, 'course'],
    ['recipes', 86, 'sound'],
    ['scene-kit', 287, 'picture'],
    ['shapes', 92, 'picture'],
    ['singer', 117, 'sound'],
    ['song-sequencer', 35, 'sound'],
    ['song', 145, 'sound'],
    ['stage-view', 123, 'picture'],
    ['stage3d', 331, 'picture'],
    ['stations', 110, 'course'],
    ['storage', 22, 'control'],
    ['synth', 519, 'sound'],
    ['voice-engine', 229, 'sound'],
    ['waveform', 26, 'picture'],
  ];

  /**
   * Verteilt die Chips auf gleich hohe Reihen, große zuerst. Alle haben denselben Maßstab.
   * @returns {{ name: string, lines: number, kind: string, x: number, z: number, width: number, depth: number }[]} Mittelpunkte
   */
  function placeChips(boardWidth, boardDepth) {
    const depth = (boardDepth - (ROWS - 1) * GAP) / ROWS;
    const rows = Array.from({ length: ROWS }, () => ({ lines: 0, files: [] }));
    [...files].sort((a, b) => b[1] - a[1]).forEach((file) => {
      const row = rows.reduce((least, next) => (next.lines < least.lines ? next : least));
      row.lines += file[1];
      row.files.push(file);
    });
    const scale = Math.min(...rows.map((row) => (boardWidth - (row.files.length - 1) * GAP) / row.lines));

    return rows.flatMap((row, index) => {
      const used = row.lines * scale + (row.files.length - 1) * GAP;
      let left = -used / 2;
      return row.files.map(([name, lines, kind]) => {
        const width = lines * scale;
        const chip = { name, lines, kind, width, depth, x: left + width / 2, z: -boardDepth / 2 + depth / 2 + index * (depth + GAP) };
        left += width + GAP;
        return chip;
      });
    });
  }

  const totalLines = files.reduce((sum, [, lines]) => sum + lines, 0);

  window.Studio.codeMap = { COUNTED, kinds, files, totalLines, placeChips };
})();
