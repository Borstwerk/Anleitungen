/* Bauteile der Werkbank: Gehäuse, Schneidematte, Gießrahmen mit Nummern und Tasten. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, shapes, kits, kitRules } = Studio;
  const { COLORS, roundedBox, createPrint, printText, createNameplate, createKey, createMaterial, createSolid } = kit;

  const BODY_COLOR = '#b39ad3';
  const RUNNER_COLOR = '#e6d5b2';
  const KIT_COLORS = { trap: '#e9ab22', house: '#a9d6bf', lofi: '#8fbcd6' };
  const RUNNER = { radius: 0.075, gate: 0.04 };
  const SLOT = { columns: 5, rows: 2, width: 1.5, height: 1.78, fill: 0.84 };
  const FRAME = { width: SLOT.columns * SLOT.width, height: SLOT.rows * SLOT.height, foot: 0.16 };

  /** Breit: Rahmen aufrecht links, Modell rechts. Hochformat: Modell hinten, Rahmen liegend davor. */
  function createLayout(isPortrait) {
    return isPortrait ? {
      isPortrait, width: 10.8, back: -6.7, front: 6.4, keySize: 1.45,
      mat: { x: 0, z: -4.3, width: 9.4, depth: 4.2 },
      frame: { x: 0, z: 2.95, lean: 1.36, scale: 1.12 },
      kitKeys: [-4.2, -2.55, -0.9].map((x) => ({ x, z: 4.6 })),
      stepBack: { x: 0.9, z: 4.6 }, stepOn: { x: 2.45, z: 4.6 }, play: { x: 4.2, z: 4.6 },
    } : {
      isPortrait, width: 15.6, back: -3.7, front: 2.85, keySize: 1.45,
      mat: { x: 4.2, z: -1.35, width: 6.5, depth: 4.2 },
      frame: { x: -3.45, z: -1.75, lean: 0.24, scale: 1 },
      kitKeys: [-6.5, -4.85, -3.2].map((x) => ({ x, z: 1.6 })),
      stepBack: { x: 1.7, z: 1.6 }, stepOn: { x: 3.35, z: 1.6 }, play: { x: 6.4, z: 1.6 },
    };
  }

  /* ---------- Gehäuse ---------- */

  function createCase({ width, front, back }) {
    const depth = front - back;
    const middle = (front + back) / 2;
    const group = new THREE.Group();
    group.add(
      createSolid(roundedBox(width, 1.2, depth, 0.5, 0.14), createMaterial(BODY_COLOR), { z: middle }),
      createSolid(roundedBox(width - 0.5, 0.35, depth - 0.5, 0.4, 0.05), createMaterial(COLORS.base, { roughness: 0.9 }), { y: -1.15, z: middle }),
    );
    return group;
  }

  function createCasePrint({ width, front, back, stepBack, stepOn, play, keySize }) {
    const middle = (front + back) / 2;
    const print = createPrint(width, front - back, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      const label = (text, { x, z }) => printText(pen, text, x, z - middle + keySize / 2 + 0.38, 0.3, { align: 'center' });
      label('Zurück', stepBack);
      label('Weiter', stepOn);
      label('Start', play);
    });
    print.position.set(0, 0.004, middle);
    return print;
  }

  /** Schneidematte mit Raster, wie sie Modellbauer benutzen. */
  function createMat({ mat }) {
    const group = new THREE.Group();
    const print = createPrint(mat.width - 0.3, mat.depth - 0.3, (pen) => {
      const halfWidth = mat.width / 2 - 0.25;
      const halfDepth = mat.depth / 2 - 0.25;
      pen.strokeStyle = 'rgba(179, 154, 211, 0.5)';
      for (let x = -Math.floor(halfWidth * 2) / 2; x <= halfWidth; x += 0.5) drawLine(pen, x, -halfDepth, x, halfDepth, x % 1 === 0);
      for (let z = -Math.floor(halfDepth * 2) / 2; z <= halfDepth; z += 0.5) drawLine(pen, -halfWidth, z, halfWidth, z, z % 1 === 0);
    });
    print.position.set(mat.x, 0.045, mat.z);
    group.add(createSolid(roundedBox(mat.width, 0.05, mat.depth, 0.2, 0.015), createMaterial('#3a2540', { roughness: 0.9, clearcoat: 0 }), { x: mat.x, y: 0.04, z: mat.z }), print);
    return group;
  }

  function drawLine(pen, x1, y1, x2, y2, isStrong) {
    pen.lineWidth = isStrong ? 0.028 : 0.012;
    pen.beginPath();
    pen.moveTo(x1, y1);
    pen.lineTo(x2, y2);
    pen.stroke();
  }

  const createBackPrint = ({ width, back }) => kit.createBackPrint(width, back, 'Bausatz', 'Kein Teil übrig? Dann ist der Song fertig.');

  function createUnderside({ front, back }) {
    const plate = createNameplate(9.4, '3 Bausätze, 29 Schritte', ['Kleber nicht enthalten.', 'Anleitung gilt auch für Menschen ohne Geduld.']);
    plate.position.set(0, -1.512, (front + back) / 2);
    return plate;
  }

  /* ---------- Gießrahmen ---------- */

  /** @returns {{ group, slots, tags }} `slots` sind die Plätze der Teile, `tags` ihre Nummernschilder */
  function createFrame({ frame }, count) {
    const group = new THREE.Group();
    const surface = createMaterial(RUNNER_COLOR);
    const runner = (length, position, isUpright) => {
      const mesh = createSolid(new THREE.CapsuleGeometry(RUNNER.radius, length, 6, 14), surface, position);
      if (!isUpright) mesh.rotation.z = Math.PI / 2;
      return mesh;
    };
    for (let row = 0; row <= SLOT.rows; row++) group.add(runner(FRAME.width, { y: FRAME.foot + row * SLOT.height }));
    for (let column = 0; column <= SLOT.columns; column++) {
      group.add(runner(FRAME.height, { x: -FRAME.width / 2 + column * SLOT.width, y: FRAME.foot + FRAME.height / 2 }, true));
    }
    const slots = Array.from({ length: count }, (_, index) => {
      const slot = new THREE.Object3D();
      const row = Math.floor(index / SLOT.columns);
      slot.position.set(
        -FRAME.width / 2 + ((index % SLOT.columns) + 0.5) * SLOT.width,
        FRAME.foot + (SLOT.rows - row - 0.5) * SLOT.height, 0);
      group.add(slot);
      return slot;
    });
    const tags = slots.map((slot, index) => {
      const tag = createTag(index);
      tag.mesh.position.set(-SLOT.width / 2 + 0.3, SLOT.height / 2 - 0.02, 0.09);
      slot.add(tag.mesh);
      return tag;
    });
    group.position.set(frame.x, 0, frame.z);
    group.rotation.x = -frame.lean;
    group.scale.setScalar(frame.scale);
    return { group, slots, tags };
  }

  function createTag(index) {
    const surface = createMaterial(COLORS.ink);
    const mesh = createSolid(new THREE.BoxGeometry(0.46, 0.34, 0.06), surface);
    mesh.add(shapes.label(0.46, 0.34, String(index + 1), COLORS.darkInk, { x: 0, y: 0, z: 0.034 }));
    return { mesh, surface };
  }

  /** Zwei Angüsse, an denen das Teil im Rahmen hängt. Sie bleiben stehen, wenn es herausgebrochen ist. */
  function createGates(slot, partHeight) {
    const length = Math.max((SLOT.height - partHeight) / 2, 0.08);
    const surface = createMaterial(RUNNER_COLOR);
    [-1, 1].forEach((side) => slot.add(createSolid(
      new THREE.CylinderGeometry(RUNNER.gate, RUNNER.gate, length, 10), surface, { y: side * (SLOT.height - length) / 2 })));
  }

  /* ---------- Modellteile ---------- */

  const BUILDERS = { trap: Studio.createMousetrap, house: Studio.createHouse, lofi: Studio.createRecorder };

  /**
   * Baut die Teile eines Bausatzes. Jedes hängt in einer Gruppe, deren Ursprung in seiner Mitte liegt,
   * damit es zwischen Rahmen und Modell fliegen kann.
   */
  function createPieces(kitName) {
    const plan = kits[kitName];
    const colors = plan.steps.map((step) => kitRules.colorOf(plan, step));
    return BUILDERS[kitName](colors).map(({ meshes, extras = [], facing, animate }, index) => {
      const inner = new THREE.Group();
      inner.add(...meshes);
      const bounds = new THREE.Box3().setFromObject(inner);
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      inner.position.copy(center).negate();
      extras.forEach((extra) => inner.add(extra));
      const group = new THREE.Group();
      group.add(inner);
      const touchable = [];
      group.traverse((node) => {
        if (!node.isMesh || extras.includes(node)) return;
        node.userData = { action: 'piece', index, gesture: 'tap' };
        touchable.push(node);
      });
      const height = facing === 'top' ? size.z : size.y;
      const slotScale = Math.min((SLOT.width * SLOT.fill) / size.x, (SLOT.height * SLOT.fill * 0.86) / height, 0.9);
      return { index, group, touchable, center, facing, animate, slotScale, slotHeight: height * slotScale, share: 0, pulse: 0 };
    });
  }

  /* ---------- Tasten ---------- */

  function createLabelKey(text, color, position, size, userData, textSize = 0.42) {
    const key = createKey({
      size, color, hasLamp: false,
      drawCap(pen) {
        pen.fillStyle = COLORS.darkInk;
        printText(pen, text, 0, textSize * 0.34, textSize, { align: 'center', maxWidth: size - 0.22, weight: 800 });
      },
    });
    key.root.position.set(position.x, 0, position.z);
    key.cap.userData = { ...userData, gesture: 'press' };
    return Object.assign(key, { press: 0, level: 0 });
  }

  const createKitKeys = ({ kitKeys, keySize }) => Object.entries(kits).map(([name, { name: label }], index) => (
    Object.assign(createLabelKey(label, KIT_COLORS[name], kitKeys[index], keySize, { action: 'kit', name }), { name })));

  const createStepKeys = ({ stepBack, stepOn, keySize }) => [
    createLabelKey('−', COLORS.ink, stepBack, keySize, { action: 'step', by: -1 }, 1.1),
    createLabelKey('+', COLORS.ink, stepOn, keySize, { action: 'step', by: 1 }, 1.1),
  ];

  Studio.workbenchParts = {
    createLayout, createCase, createCasePrint, createMat, createBackPrint, createUnderside, createFrame, createGates, createPieces, createKitKeys, createStepKeys,
  };
})();
