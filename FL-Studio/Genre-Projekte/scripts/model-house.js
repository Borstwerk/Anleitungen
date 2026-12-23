/* House: ein Haus. Die Kick ist das Fundament, die Fenster leuchten mit den Akkorden, durch die Tür kommt der Bass. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, createMaterial } = Studio.kit;
  const { block, box, ball, rod, plate, polygon, pivot } = Studio.shapes;

  const GROUND = 0.22;
  const FLOOR = 0.52; // Oberkante des Fundaments
  const WALL = { width: 3.3, height: 1.65, depth: 2.1 };
  const EAVES = FLOOR + WALL.height;
  const GABLE = 1.15;
  const WINDOWS = [-1.02, 1.02];
  const PUFFS = 4;

  function createWalls(color) {
    const dark = createMaterial(COLORS.well, { roughness: 1 });
    const front = WALL.depth / 2 + 0.01;
    return [
      block(WALL.width, WALL.height, WALL.depth, createMaterial(color), { y: EAVES }),
      ...WINDOWS.map((x) => box(0.72, 0.72, 0.02, dark, { x, y: FLOOR + 0.95, z: front })),
      box(0.66, 1.12, 0.02, dark, { y: FLOOR + 0.57, z: front }),
    ];
  }

  function createWindows(color) {
    const frame = createMaterial(color);
    const glass = createMaterial('#f7e6b0', { emissive: '#ffc64a', emissiveIntensity: 0 });
    const front = WALL.depth / 2 + 0.07;
    const y = FLOOR + 0.95;
    return {
      meshes: WINDOWS.flatMap((x) => [
        box(0.86, 0.86, 0.1, frame, { x, y, z: front }),
        ...[-0.19, 0.19].flatMap((dx) => [-0.19, 0.19].map((dy) => box(0.31, 0.31, 0.04, glass, { x: x + dx, y: y + dy, z: front + 0.05 }))),
      ]),
      facing: 'front',
      animate({ pulse }) { glass.emissiveIntensity = pulse * 1.6; },
    };
  }

  function createDoor(color) {
    const z = WALL.depth / 2 + 0.06;
    const y = FLOOR + 0.57;
    const leaf = pivot({ x: -0.32, y, z },
      box(0.64, 1.1, 0.09, createMaterial(color), { y, z }),
      ball(0.06, createMaterial('#f2b21c'), { x: 0.2, y, z: z + 0.09 }));
    return { meshes: [leaf], facing: 'front', animate({ pulse }) { leaf.rotation.y = -pulse * 1.1; } };
  }

  function createRoof(color) {
    const overhang = 0.42;
    const run = WALL.width / 2 + overhang;
    const slope = GABLE / (WALL.width / 2);
    const thickness = 0.17;
    const drop = overhang * slope;
    // Beide Dachflächen aus einem Umriss, der dem Giebel folgt.
    const outline = polygon([-run, -drop], [0, GABLE], [run, -drop], [run, -drop + thickness], [0, GABLE + thickness * 1.25], [-run, -drop + thickness]);
    return { meshes: [plate(outline, WALL.depth + 0.5, createMaterial(color), { y: EAVES, z: WALL.depth / 2 + 0.25 })], facing: 'front' };
  }

  function createChimney(color) {
    const x = 0.95;
    const top = EAVES + GABLE + 0.42;
    const smoke = new THREE.MeshStandardMaterial({ color: COLORS.ink, roughness: 1, transparent: true, opacity: 0.85 });
    const puffs = Array.from({ length: PUFFS }, () => ball(0.2, smoke, { x, y: top }));
    puffs.forEach((puff) => { puff.scale.setScalar(0); });
    return {
      meshes: [block(0.46, 1.1, 0.46, createMaterial(color), { x, y: top, z: -0.3 }), block(0.6, 0.14, 0.6, createMaterial(COLORS.ink), { x, y: top + 0.1, z: -0.3 })],
      extras: puffs, facing: 'front',
      animate({ beat, isPlaying }) {
        puffs.forEach((puff, index) => {
          const rise = (beat / 4 + index / PUFFS) % 1;
          puff.position.set(x + Math.sin(rise * 5) * 0.14, top + 0.25 + rise * 1.1, -0.3);
          puff.scale.setScalar(isPlaying ? Math.sin(rise * Math.PI) * 1.1 : 0);
        });
      },
    };
  }

  function createTree(color) {
    const leaves = createMaterial(color, { roughness: 0.8 });
    const position = { x: 2.25, z: 0.95 };
    return {
      meshes: [
        rod(0.09, 0.7, createMaterial('#8a5a3c'), { ...position, y: GROUND + 0.35 }),
        ball(0.44, leaves, { ...position, y: GROUND + 1 }), ball(0.32, leaves, { ...position, y: GROUND + 1.45 }),
      ],
      facing: 'front',
    };
  }

  /** @param {string[]} colors Farbe jedes Schritts */
  Studio.createHouse = ([ground, foundation, walls, windows, door, gable, roof, chimney, tree, flag]) => [
    { meshes: [block(5.5, GROUND, 3.5, createMaterial(ground, { roughness: 0.8 }), { y: GROUND }, 0.4)], facing: 'top' },
    { meshes: [block(3.7, FLOOR - GROUND, 2.5, createMaterial(foundation), { y: FLOOR })], facing: 'top' },
    { meshes: createWalls(walls), facing: 'front' },
    createWindows(windows),
    createDoor(door),
    {
      meshes: [plate(polygon([-WALL.width / 2, 0], [WALL.width / 2, 0], [0, GABLE]), WALL.depth, createMaterial(gable), { y: EAVES, z: WALL.depth / 2 })],
      facing: 'front',
    },
    createRoof(roof),
    createChimney(chimney),
    createTree(tree),
    Studio.createFlag(flag, { x: -0.62, y: EAVES + GABLE - 0.32, z: 0 }),
  ];
})();
