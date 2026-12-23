/* Bauteile der Klangbäckerei: Gehäuse, Messer, Brett, Bedienleiste und eine Maus, die auf Krümel wartet. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, shapes, STEPS } = Studio;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, createKey, createKnob, createPlayKey } = kit;
  const { block, ball, egg, rod, plate, wire, createEyes } = shapes;

  const BODY_COLOR = '#2f5f97';
  const WOOD = '#c98a4b';
  const PLACE = '#a96a32';

  /**
   * `loaf`: linkes Ende, Länge und Lage des Brots. `board`: 32 Plätze in Reihen, `z` ist die Mitte der ersten Reihe.
   * `keys`: Lage der Bedienteile auf der Leiste bei `bar`.
   */
  function createLayout(isPortrait) {
    if (isPortrait) {
      return {
        isPortrait, width: 11.2, back: -7.4, front: 7.2, keySize: 1.4,
        loaf: { left: -4.9, length: 8.9, z: -5.4 }, knife: 4.75,
        board: { columns: 8, pitch: 1.22, depth: 1.6, z: -2.3, toast: 1.12 },
        bar: 5.2, keys: { cut: -4.4, reverse: -2.5, pitch: -0.5, tempo: 1.5, play: 4.3 },
      };
    }
    return {
      isPortrait, width: 17, back: -5.2, front: 5.2, keySize: 1.2,
      loaf: { left: -7.8, length: 14.2, z: -3.3 }, knife: 7.4,
      board: { columns: 16, pitch: 0.985, depth: 1.42, z: -0.62, toast: 0.92 },
      bar: 3.45, keys: { cut: -7.2, reverse: -5.4, pitch: -3.4, tempo: -1.4, play: 7.1 }, mouse: 5.1,
    };
  }

  /** Mitte eines Platzes auf dem Brett. */
  function placePosition({ board }, step) {
    const row = Math.floor(step / board.columns);
    return { x: ((step % board.columns) - (board.columns - 1) / 2) * board.pitch, z: board.z + row * board.depth };
  }

  const boardBounds = ({ board }) => {
    const rows = STEPS / board.columns;
    return { width: board.columns * board.pitch + 0.3, depth: rows * board.depth + 0.26, z: board.z + ((rows - 1) / 2) * board.depth };
  };

  function createCase(layout) {
    const { width, front, back, loaf, knife } = layout;
    const depth = front - back;
    const middle = (front + back) / 2;
    const board = boardBounds(layout);
    const tray = loaf.length + (knife - loaf.left - loaf.length) + 1.1;
    const group = new THREE.Group();
    group.add(
      createSolid(roundedBox(width, 1.1, depth, 0.7, 0.14), createMaterial(BODY_COLOR), { z: middle }),
      createSolid(roundedBox(width - 0.5, 0.4, depth - 0.5, 0.5, 0.05), createMaterial(COLORS.base, { roughness: 0.9 }), { y: -1.05, z: middle }),
      block(tray, 0.16, 2.75, createMaterial('#efe4cc', { roughness: 0.3, clearcoat: 0.8 }), { x: loaf.left - 0.35 + tray / 2, y: 0.12, z: loaf.z }, 0.3),
      block(board.width, 0.16, board.depth, createMaterial(WOOD, { roughness: 0.6 }), { y: 0.12, z: board.z }, 0.2),
    );
    return group;
  }

  /** Vertiefungen für die Scheiben. Jede vierte ist dunkler, dort beginnt ein Schlag. */
  function createPlaces(layout) {
    const { pitch, depth } = layout.board;
    return Array.from({ length: STEPS }, (_, step) => {
      const { x, z } = placePosition(layout, step);
      const surface = createMaterial(step % 4 ? PLACE : '#7d4720', { roughness: 0.8, clearcoat: 0, emissive: '#ffcf4a', emissiveIntensity: 0 });
      const place = block(pitch - 0.1, 0.04, depth - 0.14, surface, { x, y: 0.15, z }, 0.14);
      place.userData = { action: 'place', name: step, gesture: 'tap' };
      return place;
    });
  }

  function createBarPrint({ width, front, keys, bar, keySize, isPortrait }) {
    const depth = 2 * (front - bar);
    const print = createPrint(width, depth, (pen) => {
      pen.fillStyle = COLORS.ink;
      const caption = (text, x) => printText(pen, text, x, keySize / 2 + 0.44, isPortrait ? 0.42 : 0.36, { weight: 700, maxWidth: 1.9, align: 'center' });
      caption('Schnitt', keys.cut);
      caption('Rückwärts', keys.reverse);
      caption('Tonhöhe', keys.pitch);
      caption('Tempo', keys.tempo);
      caption('Start', keys.play);
      if (!isPortrait) printText(pen, 'Klangbäckerei', 2, 0.3, 0.98, { weight: 900, maxWidth: 4.9, align: 'center' });
    });
    print.position.set(0, 0.004, bar);
    return print;
  }

  const createBackPrint = ({ width, back }) => kit.createBackPrint(width, back, 'Sampling', 'Frisch geschnitten, nie gestreckt.', COLORS.ink);

  function createUnderside({ width, front, back }) {
    const nameplate = kit.createNameplate(Math.min(6.6, width - 2), 'Klangbäckerei 13', ['Nur eigenes oder freigegebenes Mehl verwenden.', 'Krümel bitte der Maus überlassen.']);
    nameplate.position.set(0, -1.454, (front + back) / 2);
    return nameplate;
  }

  /** Brotmesser, quer zum Laib. Die Schneide liegt bei y = 0. */
  function createKnife() {
    const group = new THREE.Group();
    const blade = new THREE.Shape();
    blade.moveTo(-1.45, 0.28);
    for (let tooth = 0; tooth < 14; tooth++) {
      const x = -1.35 + tooth * 0.205;
      blade.quadraticCurveTo(x + 0.05, -0.03, x + 0.2, 0.04);
    }
    blade.lineTo(1.6, 0.6);
    blade.lineTo(-1, 0.6);
    blade.quadraticCurveTo(-1.4, 0.55, -1.45, 0.28);
    const steel = createMaterial('#e8eaea', { metalness: 0.75, roughness: 0.22 });
    const handle = createMaterial('#d9423f', { roughness: 0.3, clearcoat: 0.9 });
    group.add(
      plate(blade, 0.07, steel, { z: 0.035 }),
      block(1.7, 0.42, 0.3, handle, { x: 2.35, y: 0.62 }, 0.14),
      ...[1.9, 2.75].map((x) => {
        const rivet = rod(0.06, 0.34, steel, { x, y: 0.41 });
        rivet.rotation.x = Math.PI / 2;
        return rivet;
      }),
    );
    group.rotation.y = -Math.PI / 2; // Griff nach vorn
    const root = new THREE.Group();
    root.add(group);
    const targets = [...group.children];
    targets.forEach((node) => { node.userData = { action: 'cut', gesture: 'tap' }; });
    return { root, targets };
  }

  function createMouse() {
    const root = new THREE.Group();
    const fur = createMaterial('#b9aca0', { roughness: 0.85, clearcoat: 0 });
    const pink = createMaterial('#e9a29a', { roughness: 0.6 });
    const head = new THREE.Group();
    head.position.set(0, 0.78, 0.2);
    head.add(
      egg([0.38, 0.33, 0.42], fur, {}), ball(0.07, pink, { y: -0.03, z: 0.44 }),
      ...[-0.33, 0.33].map((x) => egg([0.24, 0.26, 0.07], fur, { x, y: 0.32, z: -0.08 })),
      ...[-0.33, 0.33].map((x) => egg([0.16, 0.18, 0.05], pink, { x, y: 0.32, z: -0.03 })),
      ...createEyes(0.1, [[-0.15, 0.1, 0.32], [0.15, 0.1, 0.32]], [-0.7, 0.2, 0.7]),
    );
    const crumb = egg([0.13, 0.09, 0.11], createMaterial('#f8e3b4', { roughness: 0.9, clearcoat: 0 }), { y: 0.44, z: 0.58 });
    root.add(
      egg([0.46, 0.5, 0.42], fur, { y: 0.42 }), crumb, head,
      ...[-0.17, 0.17].map((x) => egg([0.09, 0.09, 0.2], pink, { x, y: 0.42, z: 0.44 })),
      ...[-0.24, 0.24].map((x) => egg([0.13, 0.07, 0.24], pink, { x, y: 0.05, z: 0.36 })),
      wire([[0.2, 0.08, -0.3], [0.7, 0.07, -0.42], [0.95, 0.07, 0], [0.8, 0.07, 0.4]], 0.045, pink, { isSmooth: true }),
    );
    return { root, head };
  }

  /* ---------- Bedienleiste ---------- */

  const ICONS = {
    /** Laib mit zwei Schnitten */
    cut(pen, unit) {
      pen.fillRect(-3 * unit, -1.6 * unit, 6 * unit, 3.4 * unit);
      pen.globalCompositeOperation = 'destination-out';
      [-1.2, 0.8].forEach((x) => pen.fillRect(x * unit, -2 * unit, 0.5 * unit, 4.4 * unit));
      pen.globalCompositeOperation = 'source-over';
    },
    /** Pfeil nach links */
    reverse(pen, unit) {
      pen.beginPath();
      [[-3, 0], [0, -2.4], [0, -0.7], [3, -0.7], [3, 0.7], [0, 0.7], [0, 2.4]].forEach(([x, y]) => pen.lineTo(x * unit, y * unit));
      pen.fill();
    },
  };

  function createControls({ keys, bar, keySize }) {
    const [cutKey, reverseKey] = ['cut', 'reverse'].map((name) => {
      const key = createKey({
        size: keySize, color: name === 'cut' ? '#e9ab22' : '#f0e2c4', hasLamp: false,
        drawCap(pen) { pen.fillStyle = COLORS.darkInk; ICONS[name](pen, keySize / 10); },
      });
      key.root.position.set(keys[name], 0, bar);
      key.cap.userData = { action: name, gesture: 'press' };
      return Object.assign(key, { press: 0, level: 0 });
    });
    const playKey = createPlayKey(keySize);
    playKey.root.position.set(keys.play, 0, bar);
    playKey.cap.userData = { action: 'play', gesture: 'press' };
    playKey.press = 0;
    const knobs = Object.fromEntries(['pitch', 'tempo'].map((name) => {
      const knob = createKnob({ x: keys[name], z: bar, radius: keySize * 0.44 });
      knob.traverse((node) => { node.userData = { action: name, gesture: 'dial' }; });
      return [name, knob];
    }));
    return {
      cutKey, reverseKey, playKey, knobs,
      roots: [cutKey.root, reverseKey.root, playKey.root, ...Object.values(knobs)],
      targets: [cutKey.cap, reverseKey.cap, playKey.cap, ...Object.values(knobs).flatMap((knob) => knob.children)],
    };
  }

  Studio.bakeryParts = { createLayout, placePosition, createCase, createPlaces, createBarPrint, createBackPrint, createUnderside, createKnife, createMouse, createControls };
})();
