/* Trap: eine Mausefalle. Der Bügel schnappt mit der Snare zu, die Feder zittert mit den Hi-Hats. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, createMaterial } = Studio.kit;
  const { block, box, ball, disc, plate, polygon, wire, pivot } = Studio.shapes;

  const BOARD = 0.32;
  const AXLE = { x: 0.35, y: BOARD + 0.26 };
  const HOLE = { x: 1.75, width: 0.95, height: 1.25 };
  const WALL_FRONT = -1.45;

  function createCheese(color) {
    const cheese = createMaterial(color);
    const hole = createMaterial('#c9860f', { roughness: 0.9 });
    const front = 0.42;
    return {
      meshes: [
        plate(polygon([-2.15, 0], [-1.05, 0], [-1.05, 0.78]), 0.84, cheese, { y: BOARD, z: front }),
        ...[[-1.28, 0.2, 0.1], [-1.55, 0.14, 0.07], [-1.22, 0.47, 0.06]].map(([x, y, radius]) => disc(radius, 0.03, hole, { x, y: BOARD + y, z: front })),
      ],
      facing: 'front',
    };
  }

  function createWall(color) {
    const half = HOLE.width / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-2.7, 0);
    shape.lineTo(HOLE.x - half, 0).lineTo(HOLE.x - half, HOLE.height - half);
    shape.absarc(HOLE.x, HOLE.height - half, half, Math.PI, 0, true);
    shape.lineTo(HOLE.x + half, 0).lineTo(2.7, 0).lineTo(2.7, 2.45).lineTo(-2.7, 2.45);
    const skirting = createMaterial(COLORS.ink);
    return {
      meshes: [
        plate(shape, 0.24, createMaterial(color), { z: WALL_FRONT }),
        box(2.7 + HOLE.x - half, 0.3, 0.08, skirting, { x: (HOLE.x - half - 2.7) / 2, y: 0.47, z: WALL_FRONT + 0.04 }),
        // Dahinter ist es dunkel.
        box(HOLE.width + 0.3, HOLE.height + 0.15, 0.05, createMaterial(COLORS.well, { roughness: 1 }), { x: HOLE.x, y: HOLE.height / 2, z: WALL_FRONT - 0.26 }),
      ],
      facing: 'front',
    };
  }

  function createSpring(color) {
    const turns = 11;
    const points = Array.from({ length: turns * 12 + 1 }, (_, index) => {
      const angle = (index / 12) * Math.PI * 2;
      return [AXLE.x + Math.cos(angle) * 0.2, AXLE.y + Math.sin(angle) * 0.2, -0.72 + (index / (turns * 12)) * 1.44];
    });
    const coil = wire(points, 0.045, createMaterial(color, { metalness: 0.3 }), { isSmooth: true });
    const spring = pivot({ ...AXLE, z: 0 }, coil);
    return { meshes: [spring], facing: 'top', animate({ pulse }) { spring.scale.set(1 + pulse * 0.22, 1 + pulse * 0.22, 1 - pulse * 0.06); } };
  }

  /** Gespannt liegt der Bügel rechts. Mit der Snare schlägt er nach links auf den Käse. */
  function createBar(color) {
    const reach = AXLE.x + 2.1;
    const bar = pivot({ ...AXLE, z: 0 }, wire(
      [[AXLE.x, AXLE.y, -0.92], [reach, AXLE.y, -0.92], [reach, AXLE.y, 0.92], [AXLE.x, AXLE.y, 0.92], [AXLE.x, AXLE.y, -0.92]],
      0.08, createMaterial(color)));
    return { meshes: [bar], facing: 'top', animate({ pulse }) { bar.rotation.z = Math.min(pulse * 1.25, 1) * Math.PI * 0.86; } };
  }

  function createClamps(color) {
    const surface = createMaterial(color);
    return {
      meshes: [-0.8, 0.8].map((z) => wire(
        [[AXLE.x - 0.3, BOARD, z], [AXLE.x - 0.28, AXLE.y + 0.12, z], [AXLE.x, AXLE.y + 0.34, z], [AXLE.x + 0.28, AXLE.y + 0.12, z], [AXLE.x + 0.3, BOARD, z]],
        0.085, surface, { isSmooth: true })),
      facing: 'front',
    };
  }

  function createHoldingRod(color) {
    const y = AXLE.y + 0.3;
    const pole = pivot({ x: 2.45, y: BOARD, z: 0 }, wire(
      [[2.45, BOARD, 0], [2.45, y, 0], [-0.62, y, 0]], 0.075, createMaterial(color)));
    return { meshes: [pole], facing: 'front', animate({ pulse, beat }) { pole.rotation.z = -pulse * 0.05 * (1 + Math.sin(beat * 60) * 0.5); } };
  }

  function createTrigger(color) {
    const surface = createMaterial(color);
    const plank = pivot({ x: -0.72, y: BOARD, z: 0 }, block(0.5, 0.12, 1.1, surface, { x: -0.72, y: BOARD + 0.12 }), box(0.12, 0.62, 0.3, surface, { x: -0.62, y: BOARD + 0.4 }));
    return {
      meshes: [plank], facing: 'top',
      // Klappert bei jedem Roll.
      animate({ pulse, beat }) { plank.rotation.z = pulse * 0.3 * Math.abs(Math.sin(beat * Math.PI * 8)); },
    };
  }

  function createMouse(color) {
    const fur = createMaterial(color, { roughness: 0.75, clearcoat: 0 });
    const pink = createMaterial('#e8759c');
    const dark = createMaterial(COLORS.darkInk);
    const at = (x, y, z) => ({ x: HOLE.x + x, y: 0.62 + y, z: WALL_FRONT + z });
    const head = ball(0.36, fur, at(0, 0, 0));
    head.scale.set(0.9, 0.9, 1.25);
    const ear = (x) => disc(0.18, 0.07, fur, at(x, 0.36, -0.12));
    const inner = (x) => disc(0.11, 0.02, pink, at(x, 0.36, -0.075));
    const mouse = pivot(at(0, 0, 0), head, ear(-0.26), ear(0.26), inner(-0.26), inner(0.26), ball(0.08, pink, at(0, 0, 0.45)),
      ball(0.05, dark, at(-0.14, 0.12, 0.34)), ball(0.05, dark, at(0.14, 0.12, 0.34)));
    return {
      meshes: [mouse], facing: 'front',
      animate({ beat, isPlaying }) {
        // Schaut einmal pro Takt heraus und zieht sich vor der Snare auf der Drei zurück.
        const isOut = isPlaying ? Math.max(0, Math.cos((beat / 4) * Math.PI * 2)) : 1;
        mouse.position.z = WALL_FRONT + (isOut - 1) * 0.55;
      },
    };
  }

  /** @param {string[]} colors Farbe jedes Schritts */
  Studio.createMousetrap = ([board, cheese, wall, spring, bar, clamps, rod, trigger, mouse, flag]) => [
    { meshes: [block(5.3, BOARD, 2.7, createMaterial(board, { roughness: 0.8, clearcoat: 0.1 }), { y: BOARD }, 0.16)], facing: 'top' },
    createCheese(cheese), createWall(wall), createSpring(spring), createBar(bar), createClamps(clamps), createHoldingRod(rod), createTrigger(trigger), createMouse(mouse),
    Studio.createFlag(flag, { x: -2.35, y: 2.4, z: WALL_FRONT - 0.12 }),
  ];
})();
