/*
 * Das Ensemble der Mischbühne: sechs Instrumente mit Augen. Sie schauen nach vorn und stehen bei y = 0.
 * Jede Figur liefert { group, move(level) }, `level` ist ihr Ausschlag von 0 bis 1.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { createMaterial, createSolid } = Studio.kit;
  const { ball, egg, createEyes, rod, disc, block, plate, pivot } = Studio.shapes;

  const INK = '#2b1a26';
  const BONE = '#fff6e3';
  const createBrass = () => createMaterial('#e9ab22', { metalness: 0.45, roughness: 0.28, side: THREE.DoubleSide });

  function assemble(...parts) {
    const group = new THREE.Group();
    group.add(...parts);
    return group;
  }

  /** Große Trommel. Das Fell springt bei jedem Schlag nach vorn. */
  function createKick() {
    const red = createMaterial('#d9423f');
    const rim = createMaterial(BONE);
    const skin = disc(0.74, 0.06, createMaterial(BONE, { roughness: 0.6 }), { y: 0.98, z: 0.46 });
    const legs = [-0.5, 0.5].map((x) => block(0.3, 0.3, 0.7, createMaterial(INK), { x, y: 0.3 }, 0.08));
    const eyes = createEyes(0.17, [[-0.24, 1.2, 0.52], [0.24, 1.2, 0.52]]);
    const mouth = egg([0.2, 0.13, 0.05], createMaterial(INK), { y: 0.74, z: 0.5 });
    const face = assemble(skin, mouth, ...eyes);
    return {
      group: assemble(disc(0.82, 0.84, red, { y: 0.98 }), ...[-0.42, 0.42].map((z) => disc(0.88, 0.12, rim, { y: 0.98, z })), ...legs, face),
      move(level) {
        face.position.z = level * 0.16;
        mouth.scale.y = 0.05 + level * 0.16;
      },
    };
  }

  /** Zwei Handschuhe auf Federn, die zusammenschlagen. */
  function createClap() {
    const glove = createMaterial('#f6ecd6', { roughness: 0.7, clearcoat: 0.1 });
    const cuff = createMaterial('#8d5aa8');
    const hands = [-1, 1].map((side) => {
      const x = side * 0.42;
      return pivot({ x: side * 0.3, y: 0.4, z: 0 },
        rod(0.17, 0.4, cuff, { x, y: 0.6 }), rod(0.25, 0.16, cuff, { x, y: 0.84 }),
        block(0.24, 0.62, 0.66, glove, { x, y: 1.46 }, 0.12),
        ...[-0.24, 0, 0.24].map((z) => egg([0.12, 0.3, 0.12], glove, { x, y: 1.6, z })),
        egg([0.12, 0.13, 0.26], glove, { x, y: 1.14, z: 0.42 }));
    });
    const eyes = createEyes(0.15, [[-0.2, 0.5, 0.46], [0.2, 0.5, 0.46]]);
    return {
      group: assemble(egg([0.6, 0.36, 0.5], cuff, { y: 0.32 }), ...hands, ...eyes),
      move(level) { hands.forEach((hand, index) => { hand.rotation.z = (index ? -1 : 1) * (Math.min(level * 1.6, 1) * 0.62 - 0.32); }); },
    };
  }

  /** Hi-Hat auf einem Ständer, die Augen sitzen auf dem oberen Becken. */
  function createHat() {
    const brass = createBrass();
    const steel = createMaterial('#cfc8bb', { metalness: 0.6, roughness: 0.3 });
    const cymbal = (y, direction) => {
      const mesh = createSolid(new THREE.ConeGeometry(0.84, 0.2, 48, 1, true), brass, { y });
      mesh.rotation.x = direction > 0 ? 0 : Math.PI;
      return mesh;
    };
    const top = assemble(cymbal(0.1, 1), ball(0.13, brass, { y: 0.2 }), ...createEyes(0.17, [[-0.22, 0.3, 0.22], [0.22, 0.3, 0.22]]));
    const feet = [0, 1, 2].map((index) => {
      const foot = rod(0.045, 0.72, steel, { x: Math.sin(index * 2.09) * 0.26, y: 0.24, z: Math.cos(index * 2.09) * 0.26 });
      foot.rotation.set(Math.cos(index * 2.09) * -0.85, 0, Math.sin(index * 2.09) * 0.85);
      return foot;
    });
    return {
      group: assemble(rod(0.05, 1.3, steel, { y: 0.85 }), ...feet, cymbal(1.42, -1), top),
      move(level) { top.position.y = 1.62 - Math.min(level * 3, 1) * 0.12; top.rotation.z = Math.min(level * 3, 1) * 0.12; },
    };
  }

  /** Kontrabass, der sich in den Hüften wiegt. */
  function createBass() {
    const wood = createMaterial('#a35b2c', { roughness: 0.3, clearcoat: 0.8 });
    const dark = createMaterial(INK);
    const outline = new THREE.Shape();
    outline.moveTo(0, 0);
    outline.bezierCurveTo(0.78, 0, 0.82, 0.66, 0.44, 0.78);
    outline.bezierCurveTo(0.36, 0.86, 0.6, 1.0, 0.52, 1.2);
    outline.bezierCurveTo(0.44, 1.42, 0.14, 1.36, 0, 1.44);
    outline.bezierCurveTo(-0.14, 1.36, -0.44, 1.42, -0.52, 1.2);
    outline.bezierCurveTo(-0.6, 1.0, -0.36, 0.86, -0.44, 0.78);
    outline.bezierCurveTo(-0.82, 0.66, -0.78, 0, 0, 0);
    const strings = [-0.07, 0, 0.07].map((x) => rod(0.012, 1.7, createMaterial(BONE), { x, y: 1.25, z: 0.33 }));
    const eyes = createEyes(0.15, [[-0.24, 1.16, 0.3], [0.24, 1.16, 0.3]]);
    const body = pivot({ x: 0, y: 0.1, z: 0 },
      plate(outline, 0.5, wood, { y: 0.16, z: 0.24 }), block(0.2, 1.2, 0.14, dark, { y: 2.34, z: 0.28 }, 0.05),
      ball(0.16, wood, { y: 2.4, z: 0.26 }), block(0.36, 0.07, 0.1, createMaterial(BONE), { y: 0.62, z: 0.34 }, 0.03), ...strings, ...eyes);
    return {
      group: assemble(rod(0.05, 0.24, dark, { y: 0.12 }), body),
      move(level) {
        body.rotation.z = Math.min(level * 1.4, 1) * 0.12;
        strings.forEach((string, index) => { string.position.x = (index - 1) * 0.07 + Math.min(level, 1) * (index % 2 ? 0.03 : -0.03); });
      },
    };
  }

  /** Akkordeon, das mit den Akkorden atmet. */
  function createPad() {
    const blue = createMaterial('#3f6fb5');
    const folds = Array.from({ length: 7 }, (_, index) => block(0.13, index % 2 ? 0.86 : 1.02, index % 2 ? 0.52 : 0.64, createMaterial(index % 2 ? '#d9423f' : BONE), { y: index % 2 ? 1.12 : 1.2 }, 0.05));
    const sides = [-1, 1].map((side) => {
      const buttons = [0.42, 0.62, 0.82, 1.02].map((y) => ball(0.05, createMaterial(BONE), { x: side * 0.1, y, z: 0.4 }));
      return assemble(block(0.36, 1.16, 0.76, blue, { y: 1.28 }, 0.1), ...buttons, ...createEyes(0.17, [[0, 1.36, 0.22]]));
    });
    return {
      group: assemble(...folds, ...sides),
      move(level) {
        const width = 0.62 + Math.min(level * 1.5, 1) * 0.42;
        sides.forEach((part, index) => { part.position.x = (index ? 1 : -1) * width; part.rotation.z = (index ? -1 : 1) * width * 0.1; });
        folds.forEach((fold, index) => { fold.position.x = ((index - 3) / 3) * (width - 0.24); });
      },
    };
  }

  /** Das singende Gebiss, diesmal mit Blick ins Publikum. */
  function createLead() {
    const { group: dentures, setMouth } = Studio.createDentures();
    dentures.position.x = 0.7;
    const group = assemble(dentures);
    group.rotation.y = -Math.PI / 2;
    group.scale.setScalar(0.82);
    return { group: assemble(group), move(level) { setMouth(Math.min(1, level * 2.2)); } };
  }

  const builders = { kick: createKick, clap: createClap, hat: createHat, bass: createBass, pad: createPad, lead: createLead };

  Studio.createFigure = (name) => builders[name]();
})();
