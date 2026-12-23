/*
 * Maße der Maschine: wo auf der Frontplatte sitzt was?
 * Einheiten sind frei gewählt, eine Taste ist etwa 1,5 breit. x zeigt nach rechts, z zum Betrachter.
 */
(() => {
  'use strict';

  const KEY_SIZE = 1.48;
  const ROW_PITCH = 2.72;
  const KEY_COUNT = 16;

  /** Breites Gerät mit 2 × 8 Tasten für Querformat, hohes mit 4 × 4 für Hochformat. */
  function createMachineLayout(isPortrait) {
    const shape = isPortrait
      ? { columns: 4, columnPitch: 1.86, width: 8.2, headDepth: 3.75 }
      : { columns: 8, columnPitch: 1.82, width: 15.6, headDepth: 3.55 };
    const rows = KEY_COUNT / shape.columns;
    const depth = shape.headDepth + rows * ROW_PITCH + 0.15;
    const back = -depth / 2;
    const firstColumn = (-(shape.columns - 1) / 2) * shape.columnPitch;

    const keys = Array.from({ length: KEY_COUNT }, (_, index) => ({
      x: firstColumn + (index % shape.columns) * shape.columnPitch,
      z: back + shape.headDepth + KEY_SIZE / 2 + Math.floor(index / shape.columns) * ROW_PITCH,
      row: Math.floor(index / shape.columns),
    }));

    const head = isPortrait
      ? {
        display: { x: -1.02, z: back + 1.95, width: 5.3, depth: 2.28 },
        play: { x: 2.79, z: back + 1.2 },
        knob: { x: 2.79, z: back + 2.72, radius: 0.4 },
        speaker: null,
      }
      : {
        display: { x: 0.92, z: back + 1.85, width: 5.8, depth: 2.5 },
        play: { x: firstColumn + 7 * shape.columnPitch, z: back + 1.75 },
        knob: { x: firstColumn + 6 * shape.columnPitch - 0.08, z: back + 1.75, radius: 0.66 },
        speaker: { left: -7.1, right: -2.55, near: back + 2.95, far: back + 1.05 },
      };

    return { isPortrait, width: shape.width, depth, height: 1.25, keySize: KEY_SIZE, keys, ...head };
  }

  window.Studio.createMachineLayout = createMachineLayout;
})();
