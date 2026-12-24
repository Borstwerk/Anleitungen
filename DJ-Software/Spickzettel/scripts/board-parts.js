/* Bauteile des Bahnsteigs: Podest, Tafel mit Beschriftung, Koffer. Der Boden des Bahnsteigs liegt bei y = 0. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, createMaterial, createSolid, createPrint, printText, orientPrint, createBackPrint, createNameplate } = Studio.kit;
  const { RIGHT, FRONT, DOWN, block, ball, label } = Studio.shapes;

  /** `narrow` gilt auf dem Handy: Dort zählt lesbare Schrift, also bleiben die Reisenden weg. */
  const PLATFORM = { width: 15.4, narrow: 11.6, depth: 4.4, height: 0.9 };
  const BOARD = { width: 11, height: 6.35, depth: 0.8, bottom: 0.45, z: -1.1 }; // `z` ist die Vorderseite
  const HEAD = { width: 10.4, height: 1, y: 6.02 };
  const ROWS = { x: 1.55, width: 7.3, height: 0.68, top: 4.93, pitch: 0.78 };
  const NAMES = { x: -3.6, width: 2.86 };
  const LAMP_X = -5.32;
  const KEYS = [['back', '◀', -1.45, '#8fbcd6'], ['shuffle', 'Zufall', 0, '#f0ac1c'], ['next', '▶', 1.45, '#a9d6bf']];
  /** x, z, Höhe, Größe, Farbe, Kopfbedeckung, siehe dance-floor.js */
  const GUESTS = [[-6.6, 0.2, 1.7, 1.2, '#ee6a34', 'cap'], [6.6, -0.1, 1.7, 1.32, '#8fbcd6', 'bobble']];

  const rowY = (index) => ROWS.top - index * ROWS.pitch;
  const createBright = (color, glow) => createMaterial(color, { emissive: color, emissiveIntensity: glow });

  function createPlatform(width) {
    const root = new THREE.Group();
    const front = PLATFORM.depth / 2;
    const nameplate = createNameplate(6.4, 'Spickzettel', ['Sechs Programme, sechs Namen.', 'Bitte zurücktreten, Wörter fahren durch.']);
    nameplate.position.y = -PLATFORM.height - 0.004;
    const edge = block(width - 0.5, 0.012, 0.16, createBright('#fff6e3', 0.2), { y: 0.012, z: front - 0.36 }, 0.02);
    root.add(
      createSolid(Studio.kit.roundedBox(width, PLATFORM.height, PLATFORM.depth, 0.35, 0.1), createMaterial('#5d4353')),
      edge, nameplate, label(4.6, 0.56, 'Gleis 1 bis 9', COLORS.ink, { y: -0.45, z: front + 0.006 }),
    );
    return root;
  }

  /** Alles an der Tafel, was sich nicht bewegt. Die Vorderseite liegt bei z = 0. */
  function createBoard(programs) {
    const root = new THREE.Group();
    root.position.z = BOARD.z;
    const shell = createMaterial(COLORS.body);
    const top = BOARD.bottom + BOARD.height;
    root.add(block(BOARD.width, BOARD.height, BOARD.depth, shell, { y: top, z: -BOARD.depth / 2 }, 0.16));
    [-3.6, 3.6].forEach((x) => root.add(block(0.5, BOARD.bottom + 0.2, 0.5, shell, { x, y: BOARD.bottom + 0.1, z: -BOARD.depth / 2 }, 0.06)));
    const motto = createBackPrint(BOARD.width, -BOARD.depth, 'Spickzettel', 'Rückseite. Abschreiben erlaubt.', COLORS.ink);
    motto.position.y = 3.6;
    root.add(motto);

    const lamps = programs.map(({ label: text }, index) => {
      const y = rowY(index);
      const name = createPrint(NAMES.width, ROWS.height, (pen) => {
        pen.fillStyle = COLORS.ink;
        printText(pen, text, -NAMES.width / 2, 0.13, 0.37, { maxWidth: NAMES.width - 0.2, weight: 750 });
      });
      orientPrint(name, RIGHT, FRONT, DOWN);
      name.material.emissive = new THREE.Color('#ffffff');
      Object.assign(name.material, { emissiveMap: name.material.map, emissiveIntensity: 0.55 });
      name.position.set(NAMES.x, y, 0.012);
      const lamp = ball(0.085, new THREE.MeshStandardMaterial({ color: '#57333f', emissive: '#ffb52e', emissiveIntensity: 0, roughness: 0.3 }), { x: LAMP_X, y, z: 0.02 });
      root.add(name, lamp);
      return lamp.material;
    });

    /** Unsichtbare Flächen, damit die ganze Zeile anklickbar ist. */
    const hits = programs.map(({ name }, index) => {
      const hit = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.width - 0.3, ROWS.pitch), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hit.position.set(0, rowY(index), 0.4);
      hit.userData = { action: 'program', gesture: 'tap', name };
      root.add(hit);
      return hit;
    });
    return { root, lamps, hits };
  }

  function createSuitcase() {
    const root = new THREE.Group();
    const leather = createMaterial('#c9743f');
    const dark = createMaterial(COLORS.darkInk);
    root.add(
      block(1.15, 0.82, 0.42, leather, { y: 0.82 }, 0.1),
      ...[-0.34, 0.34].map((x) => block(0.1, 0.84, 0.44, dark, { x, y: 0.83 }, 0.02)),
      block(0.36, 0.07, 0.1, dark, { y: 0.98 }, 0.03), ...[-0.15, 0.15].map((x) => block(0.06, 0.15, 0.1, dark, { x, y: 0.95 }, 0.02)),
      label(0.5, 0.3, 'Platten', COLORS.darkInk, { y: 0.4, z: 0.225 }, '#f0e2c4'),
    );
    root.position.set(-5.3, 0, 0.75);
    root.rotation.y = 0.25;
    return root;
  }

  Studio.boardParts = { PLATFORM, BOARD, HEAD, ROWS, KEYS, GUESTS, rowY, createPlatform, createBoard, createSuitcase };
})();
