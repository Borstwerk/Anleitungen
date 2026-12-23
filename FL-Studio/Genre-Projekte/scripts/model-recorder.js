/* Lo-Fi: ein Kassettenrekorder. Die Spulen drehen sich, die Lautsprecher pumpen mit dem Bass. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, roundedBox, createMaterial, createSolid } = Studio.kit;
  const { block, box, ball, rod, disc, wire, label, pivot } = Studio.shapes;

  const FEET = 0.24;
  const CASE = { width: 5.1, height: 2.5, depth: 1.3 };
  const FRONT = CASE.depth / 2;
  const MIDDLE = FEET + CASE.height / 2;
  const TOP = FEET + CASE.height;
  const SPEAKERS = [-1.72, 1.72];
  const SPOOLS = [-0.36, 0.36];

  function createCase(color) {
    const geometry = roundedBox(CASE.width, CASE.depth, CASE.height, 0.3, 0.09).rotateX(Math.PI / 2);
    const dark = createMaterial(COLORS.well, { roughness: 1 });
    return {
      meshes: [
        createSolid(geometry, createMaterial(color), { y: MIDDLE, z: FRONT }),
        box(1.72, 1.2, 0.02, dark, { y: MIDDLE + 0.1, z: FRONT + 0.01 }),
        ...SPEAKERS.map((x) => disc(0.74, 0.02, dark, { x, y: MIDDLE, z: FRONT + 0.01 })),
      ],
      facing: 'front',
    };
  }

  function createCassette(color) {
    const y = MIDDLE + 0.1;
    const z = FRONT + 0.1;
    const bone = createMaterial(COLORS.ink);
    const dark = createMaterial(COLORS.darkInk);
    const spools = SPOOLS.map((x) => pivot({ x, y: y - 0.08, z },
      disc(0.17, 0.1, bone, { x, y: y - 0.08, z: z + 0.07 }),
      ...[0, 1, 2].map((index) => {
        const tooth = box(0.06, 0.3, 0.03, dark, { x, y: y - 0.08, z: z + 0.125 });
        tooth.rotation.z = (index * Math.PI) / 3;
        return tooth;
      })));
    return {
      meshes: [
        box(1.52, 0.98, 0.16, createMaterial(color), { y, z }),
        label(1.3, 0.26, 'Drums', COLORS.darkInk, { x: 0, y: y + 0.29, z: z + 0.085 }, COLORS.ink),
        ...spools,
      ],
      facing: 'front',
      animate({ beat }) { spools.forEach((spool) => { spool.rotation.z = -beat * 0.8; }); },
    };
  }

  function createSpeakers(color) {
    const ring = createMaterial(color);
    const cone = createMaterial(COLORS.darkInk, { roughness: 0.9, clearcoat: 0 });
    const cones = SPEAKERS.map((x) => pivot({ x, y: MIDDLE, z: FRONT + 0.06 },
      disc(0.54, 0.06, cone, { x, y: MIDDLE, z: FRONT + 0.09 }), ball(0.2, ring, { x, y: MIDDLE, z: FRONT + 0.1 })));
    const rings = SPEAKERS.map((x) => createSolid(new THREE.TorusGeometry(0.64, 0.1, 16, 48), ring, { x, y: MIDDLE, z: FRONT + 0.05 }));
    return { meshes: [...rings, ...cones], facing: 'front', animate({ pulse }) { cones.forEach((group) => { group.scale.set(1 + pulse * 0.05, 1 + pulse * 0.05, 1 + pulse * 0.9); }); } };
  }

  function createAerial(color) {
    const foot = { x: 1.9, y: TOP, z: -0.35 };
    const surface = createMaterial(color);
    const mast = pivot(foot, rod(0.06, 1.9, surface, { ...foot, y: TOP + 0.95 }), ball(0.13, surface, { ...foot, y: TOP + 1.95 }));
    mast.rotation.z = -0.42;
    return { meshes: [mast], facing: 'front', animate({ pulse }) { mast.rotation.z = -0.42 + pulse * 0.14; } };
  }

  function createLid(color) {
    const y = MIDDLE + 0.1;
    const z = FRONT + 0.3;
    const frame = createMaterial(color);
    const glass = createMaterial(color, { transparent: true, opacity: 0.3, roughness: 0.2 });
    const pane = box(1.72, 1.16, 0.03, glass, { y, z });
    pane.castShadow = false;
    return {
      meshes: [
        pane,
        ...[-0.64, 0.64].map((dy) => box(1.96, 0.13, 0.3, frame, { y: y + dy, z: z - 0.1 })),
        ...[-0.92, 0.92].map((x) => box(0.13, 1.4, 0.3, frame, { x, y, z: z - 0.1 })),
      ],
      facing: 'front',
    };
  }

  const createHandle = (color) => ({
    meshes: [wire([[-1.75, TOP - 0.05, 0.1], [-1.7, TOP + 0.55, 0.1], [-1.2, TOP + 0.8, 0.1], [1.2, TOP + 0.8, 0.1], [1.7, TOP + 0.55, 0.1], [1.75, TOP - 0.05, 0.1]],
      0.12, createMaterial(color), { isSmooth: true })],
    facing: 'front',
  });

  function createButtons(color) {
    const surface = createMaterial(color);
    const buttons = [-2, -1, 0, 1, 2].map((index) => block(0.42, 0.26, 0.36, surface, { x: index * 0.5, y: TOP + 0.18, z: 0.38 }, 0.08));
    return {
      meshes: buttons, facing: 'top',
      animate({ isPlaying }) { buttons[1].scale.y = isPlaying ? 0.35 : 1; },
    };
  }

  /** @param {string[]} colors Farbe jedes Schritts */
  Studio.createRecorder = ([feet, body, cassette, speakers, aerial, lid, handle, buttons, flag]) => [
    { meshes: [-1.75, 1.75].map((x) => block(0.8, FEET, 1.7, createMaterial(feet, { roughness: 0.9 }), { x, y: FEET })), facing: 'top' },
    createCase(body), createCassette(cassette), createSpeakers(speakers), createAerial(aerial), createLid(lid), createHandle(handle), createButtons(buttons),
    Studio.createFlag(flag, { x: -2.25, y: TOP, z: -0.35 }),
  ];
})();
