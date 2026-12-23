/*
 * Die Gepäckstücke: Trommel, Kassette, Mikrofon und Kaktus. Nullpunkt ist die Standfläche, vorn ist +z.
 * Keines ist höher als 1,6, sonst ginge der Deckel nicht zu.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { createMaterial, createSolid, COLORS } = Studio.kit;
  const { block, ball, egg, rod, disc, wire, createEyes, label } = Studio.shapes;

  const CREAM = '#fff6e3';
  const PLASTIC = { roughness: 0.4 };

  const createMouth = (width, position) => egg([width, 0.055, 0.04], createMaterial(COLORS.darkInk), position);

  function createDrum(color) {
    const cream = createMaterial(CREAM);
    const sticks = [-1, 1].map((side) => wire([[side * 0.62, 1.42, 0.1], [side * -0.12, 1.24, 0.24]], 0.05, createMaterial('#c98a4b', { roughness: 0.6 })));
    const lacing = Array.from({ length: 16 }, (_, index) => {
      const angle = (index / 16) * Math.PI * 2;
      const next = ((index + 1) / 16) * Math.PI * 2;
      const [low, high] = index % 2 ? [0.2, 0.98] : [0.98, 0.2];
      return wire([[Math.sin(angle) * 0.79, low, Math.cos(angle) * 0.79], [Math.sin(next) * 0.79, high, Math.cos(next) * 0.79]], 0.018, cream);
    });
    return [
      rod(0.76, 1.1, createMaterial(color, PLASTIC), { y: 0.6 }), rod(0.82, 0.17, cream, { y: 0.09 }), rod(0.82, 0.17, cream, { y: 1.1 }),
      ...lacing, ...sticks, ...createEyes(0.15, [[-0.24, 0.72, 0.76], [0.24, 0.72, 0.76]]), createMouth(0.13, { y: 0.42, z: 0.78 }),
    ];
  }

  function createCassette(color) {
    const dark = createMaterial(COLORS.darkInk);
    return [
      block(1.9, 1.24, 0.34, createMaterial(color, PLASTIC), { y: 1.24 }, 0.12),
      block(1.6, 0.74, 0.05, createMaterial(CREAM, { roughness: 0.7 }), { y: 1.13, z: 0.18 }, 0.08),
      label(1.3, 0.24, 'Chor, Loop 7', COLORS.darkInk, { y: 0.99, z: 0.212 }),
      ...[-0.4, 0.4].map((x) => disc(0.2, 0.05, dark, { x, y: 0.66, z: 0.2 })),
      ...createEyes(0.13, [[-0.4, 0.66, 0.24], [0.4, 0.66, 0.24]]),
      createMouth(0.12, { y: 0.55, z: 0.22 }),
      block(1.05, 0.22, 0.42, dark, { y: 0.24 }, 0.05),
    ];
  }

  function createMicrophone(color) {
    const metal = createMaterial('#8f8a94', { roughness: 0.3, metalness: 0.5 });
    const mesh = createSolid(new THREE.IcosahedronGeometry(0.47, 3), createMaterial('#b9b3bb', { roughness: 0.5, metalness: 0.4, flatShading: true }), { y: 1.1 });
    return [
      rod(0.5, 0.12, createMaterial(COLORS.darkInk), { y: 0.06 }), rod(0.13, 0.5, metal, { y: 0.35 }),
      createSolid(new THREE.CylinderGeometry(0.36, 0.2, 0.34, 24), createMaterial(color, PLASTIC), { y: 0.62 }),
      mesh, createSolid(new THREE.TorusGeometry(0.47, 0.055, 10, 32).rotateX(Math.PI / 2), createMaterial(color, PLASTIC), { y: 1.04 }),
      ...createEyes(0.13, [[-0.19, 1.22, 0.42], [0.19, 1.22, 0.42]]), egg([0.12, 0.09, 0.05], createMaterial('#7c2320'), { y: 0.9, z: 0.45 }),
    ];
  }

  /** Der Kaktus steht für ein Plugin eines anderen Herstellers. Den nimmt kein Koffer auf. */
  function createCactus(color) {
    const green = createMaterial(color, { roughness: 0.75, clearcoat: 0.1 });
    const needles = Array.from({ length: 18 }, (_, index) => {
      const angle = index * 2.4;
      const y = 0.75 + (index / 18) * 1.25;
      const [x, z] = [Math.sin(angle), Math.cos(angle)];
      return wire([[x * 0.36, y, z * 0.36], [x * 0.56, y + 0.05, z * 0.56]], 0.014, createMaterial(CREAM));
    });
    const arm = (side, y) => wire([[side * 0.2, y, 0], [side * 0.62, y, 0], [side * 0.68, y + 0.12, 0], [side * 0.68, y + 0.55, 0]], 0.17, green, { isSmooth: true });
    return [
      createSolid(new THREE.CylinderGeometry(0.56, 0.42, 0.56, 28), createMaterial('#c8653a', { roughness: 0.8, clearcoat: 0 }), { y: 0.28 }),
      rod(0.62, 0.16, createMaterial('#d9774a', { roughness: 0.8, clearcoat: 0 }), { y: 0.56 }),
      rod(0.4, 1.2, green, { y: 1.2 }), egg([0.4, 0.34, 0.4], green, { y: 1.8 }),
      arm(-1, 1.05), arm(1, 1.3), ball(0.17, green, { x: -0.68, y: 1.6 }), ball(0.17, green, { x: 0.68, y: 1.85 }),
      ...needles, egg([0.2, 0.13, 0.2], createMaterial('#efa3a6'), { x: 0.08, y: 2.16, z: 0.05 }),
      ...createEyes(0.13, [[-0.16, 1.5, 0.37], [0.16, 1.5, 0.37]]), createMouth(0.1, { y: 1.25, z: 0.4 }),
    ];
  }

  const builders = { drums: createDrum, choir: createCassette, voice: createMicrophone, plugin: createCactus };

  /** @returns {{ root, body, targets }} `body` wippt im Takt, `root` wandert zwischen Adresse und Koffer */
  function createCaseItem({ name, color }) {
    const root = new THREE.Group();
    const body = new THREE.Group();
    body.add(...builders[name](color));
    root.add(body);
    const targets = [];
    body.traverse((node) => {
      if (!node.isMesh) return;
      node.userData = { action: 'item', name, gesture: 'tap' };
      targets.push(node);
    });
    return { root, body, targets };
  }

  Studio.createCaseItem = createCaseItem;
})();
