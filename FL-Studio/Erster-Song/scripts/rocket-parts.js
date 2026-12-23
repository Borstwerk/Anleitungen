/* Bauteile der Startrampe: Rakete mit vier Triebwerken und Pilot, Tafel mit Flugplan, Mond. Vorn ist +z, der Boden der Rampe liegt bei y = 0. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, shapes, blueprints, flightPlan } = Studio;
  const { COLORS, roundedBox, createMaterial, createSolid, createPlayKey } = kit;
  const { block, box, ball, egg, rod, disc, wire, plate, polygon, label, createEyes } = shapes;
  const { tracks } = blueprints;
  const { sections, TOTAL_BARS } = flightPlan;

  const PAINT = { pad: '#5b3f78', board: '#2b1a26', off: '#5a4452', steel: '#8f8a94', mustard: '#e9ab22', red: '#d9423f', cream: '#fff6e3', moon: '#cbc3da', crater: '#a89fbd' };
  const HEIGHT = 1.1; // Startrampe
  const STEPS = 9;
  const TILE = { width: 5.3, height: 0.44, gap: 0.1, depth: 0.12 };

  function createLayout(isPortrait) {
    if (isPortrait) {
      return {
        isPortrait, width: 10, front: 4, back: -3.4,
        rocket: { x: 2.5, z: -0.9 }, board: { x: -1.75, z: -2.3 }, play: { x: -3.5, z: 2.3, size: 1.4 },
      };
    }
    return {
      isPortrait, width: 13.6, front: 2.9, back: -2.9,
      rocket: { x: 2.2, z: -0.3 }, board: { x: -3.05, z: -1.3 }, play: { x: 5.5, z: 1.4, size: 1.35 },
    };
  }

  /* ---------- Rampe ---------- */

  function createPad({ width, front, back }) {
    const depth = front - back;
    const z = (front + back) / 2;
    const lamps = Array.from({ length: STEPS }, (_, index) => {
      const lamp = disc(0.19, 0.1, new THREE.MeshStandardMaterial({ color: PAINT.off, roughness: 0.4 }), { x: width / 2 - 0.9 - (STEPS - 1 - index) * 0.52, y: -0.56, z: front });
      return lamp;
    });
    const text = label(4.2, 0.74, 'Startrampe', COLORS.ink, { x: -width / 2 + 2.6, y: -0.56, z: front + 0.008 });
    const solids = [
      createSolid(roundedBox(width, HEIGHT, depth, 0.6, 0.12), createMaterial(PAINT.pad, { roughness: 0.6 }), { z }),
      createSolid(roundedBox(width - 0.5, 0.4, depth - 0.5, 0.5, 0.05), createMaterial(COLORS.base, { roughness: 0.9 }), { y: -1.05, z }),
    ];
    return { solids, parts: [...solids, ...lamps, text], lamps };
  }

  function createLaunchTable() {
    const steel = createMaterial(PAINT.steel, { roughness: 0.4, metalness: 0.4 });
    const legs = [45, 135, 225, 315].map((degrees) => {
      const angle = THREE.MathUtils.degToRad(degrees);
      return rod(0.12, 0.34, steel, { x: Math.sin(angle) * 1.35, y: 0.17, z: Math.cos(angle) * 1.35 });
    });
    const ring = createSolid(new THREE.TorusGeometry(1.4, 0.14, 12, 48).rotateX(Math.PI / 2), createMaterial(PAINT.mustard), { y: 0.36 });
    return [ring, ...legs, rod(1.62, 0.05, createMaterial(COLORS.darkInk), { y: 0.025 })];
  }

  /* ---------- Tafel ---------- */

  /** Anzeige mit einem Aufdruck je Stand. Sichtbar ist immer nur einer. */
  function createCountdown() {
    const prints = Array.from({ length: STEPS + 1 }, (_, left) => {
      const text = left === 0 ? 'Start frei' : `Noch ${left} Schritt${left === 1 ? '' : 'e'}`;
      const print = label(4.6, 0.86, text, PAINT.mustard, { y: 0.02, z: 0.2 });
      print.visible = false;
      return print;
    });
    const root = new THREE.Group();
    root.add(block(5, 1, 0.36, createMaterial(PAINT.board), { y: 0.5 }, 0.12), ...prints);
    return { root, show: (left) => prints.forEach((print, index) => { print.visible = index === left; }) };
  }

  function createBoard({ x, z }) {
    const root = new THREE.Group();
    root.position.set(x, 0, z);
    const steel = createMaterial(PAINT.steel, { roughness: 0.4, metalness: 0.4 });
    const rowStep = TILE.height + TILE.gap;
    const top = 3.42;
    const width = TILE.width + 0.5;
    const panel = block(width, 2.84, 0.24, createMaterial(PAINT.board, { roughness: 0.7 }), { y: top + 0.28 }, 0.14);
    const unit = TILE.width / TOTAL_BARS;
    const tiles = tracks.flatMap(({ name, color }, row) => sections.map(({ start, bars }, section) => {
      const surface = createMaterial(color, { roughness: 0.4 });
      const tile = block(bars * unit - 0.08, TILE.height, TILE.depth, surface, {
        x: -TILE.width / 2 + (start + bars / 2) * unit, y: top - row * rowStep, z: 0.15,
      }, 0.05);
      tile.userData = { action: 'tile', name: `${name} ${section}`, gesture: 'tap', track: name, section, color: new THREE.Color(color) };
      return tile;
    }));
    const heads = sections.map(({ label: text, start, bars }) => label(
      bars * unit - 0.02, 0.3, text.replace('Strophe', 'Str.').replace('Refrain', 'Ref.'), COLORS.ink, { x: -TILE.width / 2 + (start + bars / 2) * unit, y: top - 4 * rowStep - 0.1, z: 0.126 }));
    const countdown = createCountdown();
    countdown.root.position.y = top + 0.86;
    root.add(rod(0.13, top, steel, { x: -2, y: top / 2, z: -0.22 }), rod(0.13, top, steel, { x: 2, y: top / 2, z: -0.22 }), panel, ...tiles, ...heads, countdown.root);
    return { root, tiles, panel, countdown };
  }

  /* ---------- Rakete ---------- */

  const turned = (points, surface) => createSolid(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 48), surface);

  /** Trägt je nach Stil etwas anderes auf dem Kopf. */
  function createPilot() {
    const root = new THREE.Group();
    const dark = createMaterial(COLORS.darkInk);
    const red = createMaterial(PAINT.red);
    const hats = {
      pop: [egg([0.17, 0.12, 0.07], red, { x: -0.17, y: 0.36, z: 0.2 }), egg([0.17, 0.12, 0.07], red, { x: 0.17, y: 0.36, z: 0.2 }), ball(0.08, createMaterial(PAINT.mustard), { y: 0.36, z: 0.24 })],
      hiphop: [egg([0.38, 0.2, 0.34], red, { y: 0.27 }), box(0.56, 0.05, 0.24, red, { y: 0.23, z: 0.3 })],
      house: [box(0.76, 0.05, 0.05, dark, { y: 0.17, z: 0.4 }), egg([0.17, 0.13, 0.05], dark, { x: -0.17, y: 0.1, z: 0.41 }), egg([0.17, 0.13, 0.05], dark, { x: 0.17, y: 0.1, z: 0.41 })],
      lofi: [
        createSolid(new THREE.TorusGeometry(0.42, 0.05, 10, 32, Math.PI), dark, { z: 0.06 }),
        disc(0.15, 0.12, createMaterial(PAINT.mustard), { x: -0.4, z: 0.1 }), disc(0.15, 0.12, createMaterial(PAINT.mustard), { x: 0.4, z: 0.1 }),
      ],
    };
    const groups = Object.fromEntries(Object.entries(hats).map(([style, meshes]) => {
      const group = new THREE.Group();
      group.add(...meshes);
      root.add(group);
      return [style, group];
    }));
    root.add(egg([0.4, 0.38, 0.36], createMaterial('#7fae5a', { roughness: 0.6 }), {}), ...createEyes(0.115, [[-0.16, 0.08, 0.31], [0.16, 0.08, 0.31]]), egg([0.1, 0.05, 0.04], dark, { y: -0.15, z: 0.33 }));
    return { root, dress: (style) => Object.entries(groups).forEach(([name, group]) => { group.visible = name === style; }) };
  }

  /** Vier Tanks im Halbkreis vor dem Rumpf, damit man von vorn alle sieht. */
  function createEngines() {
    const angles = [-82, -29, 29, 82];
    return tracks.map(({ name, color }, index) => {
      const angle = THREE.MathUtils.degToRad(angles[index]);
      const root = new THREE.Group();
      root.position.set(Math.sin(angle) * 1.12, 0, Math.cos(angle) * 1.12);
      const surface = createMaterial(color, { roughness: 0.35 });
      const tank = rod(0.4, 1.7, surface, { y: 1.35 });
      const solids = [tank, egg([0.4, 0.55, 0.4], surface, { y: 2.2 }), rod(0.42, 0.12, createMaterial(PAINT.cream), { y: 0.75 }),
        createSolid(new THREE.CylinderGeometry(0.2, 0.36, 0.42, 28), createMaterial(COLORS.darkInk), { y: 0.3 })];
      solids.forEach((mesh) => { mesh.userData = { action: 'engine', name, gesture: 'press' }; });
      const flame = new THREE.Group();
      flame.position.y = 0.12;
      [['#f2652a', 0.36, 2.1, 0], ['#ffd257', 0.22, 1.35, 0.17]].forEach(([shade, radius, length, front]) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, length, 20).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: shade, toneMapped: false }));
        cone.position.set(0, -length / 2, front); // Der helle Kern liegt vorn, sonst steckte er im großen Kegel.
        flame.add(cone);
      });
      root.add(...solids, flame);
      return { name, root, flame, solids };
    });
  }

  function createRocket() {
    const root = new THREE.Group();
    const hull = createMaterial(PAINT.cream, { roughness: 0.35 });
    const red = createMaterial(PAINT.red, { roughness: 0.35 });
    const cream = createMaterial(PAINT.cream);
    const body = turned([[0, 0.35], [0.72, 0.35], [0.88, 0.8], [0.98, 1.8], [0.96, 2.9], [0.82, 3.7]], hull);
    const nose = turned([[0.82, 3.7], [0.62, 4.3], [0.34, 4.8], [0.1, 5.08], [0, 5.12]], red);
    const fins = [-1, 1].map((side) => plate(polygon([side * 0.6, 1.5], [side * 1.55, 0.5], [side * 1.6, 0.05], [side * 0.6, 0.6]), 0.14, red, { z: -0.6 }));
    const pilot = createPilot();
    pilot.root.position.set(0, 3.02, 0.6);
    const porthole = [
      createSolid(new THREE.TorusGeometry(0.5, 0.1, 14, 40), createMaterial(PAINT.mustard, { roughness: 0.3 }), { y: 3.02, z: 0.9 }),
      disc(0.5, 0.2, createMaterial('#365a6c', { roughness: 0.8 }), { y: 3.02, z: 0.72 }),
    ];
    const band = turned([[0.975, 2.32], [1.0, 2.34], [1.0, 2.46], [0.97, 2.48]], cream);
    const engines = createEngines();
    root.add(body, nose, ...fins, band, ball(0.11, createMaterial(PAINT.mustard), { y: 5.2 }), ...porthole, pilot.root, ...engines.map((engine) => engine.root));
    const targets = [body, nose, ...porthole];
    targets.forEach((mesh) => { mesh.userData = { action: 'pilot', gesture: 'tap' }; });
    return { root, hull, pilot, engines, targets };
  }

  /* ---------- Unterwegs und Ziel ---------- */

  function createMoon() {
    const root = new THREE.Group();
    const surface = createMaterial(PAINT.moon, { roughness: 0.95, clearcoat: 0 });
    const crater = createMaterial(PAINT.crater, { roughness: 1, clearcoat: 0 });
    const ground = createSolid(new THREE.SphereGeometry(5.6, 64, 32), surface);
    ground.scale.y = 0.42;
    ground.position.y = -2.35;
    const craters = [[-3.2, 1.4, 0.62], [3.1, 2.4, 0.5], [-1.5, 3.4, 0.4], [3.8, -0.6, 0.55], [-2.4, -2, 0.7]].map(([x, z, radius]) => {
      const y = 0.42 * Math.sqrt(5.6 ** 2 - x * x - z * z);
      const dent = egg([radius, 0.1, radius], crater, { x, y: y - 2.33, z });
      dent.quaternion.setFromUnitVectors(shapes.UP, new THREE.Vector3(x, y / 0.42 ** 2, z).normalize());
      return dent;
    });
    const eyes = createEyes(0.34, [[-0.75, -1.05, 4.85], [0.75, -1.05, 4.85]]);
    const mouth = wire([[-0.4, -1.75, 5.42], [0, -1.95, 5.52], [0.4, -1.75, 5.42]], 0.07, createMaterial(COLORS.darkInk), { isSmooth: true });
    const flag = new THREE.Group();
    flag.position.set(-3, -0.37, 0.3);
    flag.add(rod(0.06, 3, createMaterial(PAINT.steel), { y: 1.5 }), block(2.1, 1.05, 0.08, createMaterial(PAINT.mustard), { x: -1.08, y: 2.95 }, 0.03), label(1.95, 0.72, 'Fertig!', COLORS.darkInk, { x: -1.08, y: 2.42, z: 0.045 }));
    root.add(ground, ...craters, ...eyes, mouth, flag);
    ground.userData = { action: 'moon', gesture: 'tap' };
    return { root, ground };
  }

  function createStartKey({ x, z, size }) {
    const key = createPlayKey(size);
    key.root.position.set(x, 0, z);
    key.cap.userData = { action: 'play', gesture: 'press' };
    key.press = 0;
    return key;
  }

  function createBackText({ width, back }) {
    const print = kit.createBackPrint(width, back, 'Erster eigener Song', 'Bitte Abstand halten.', COLORS.ink);
    print.position.z = back - 0.008;
    return print;
  }

  function createUnderside({ width, front, back }) {
    const sign = kit.createNameplate(Math.min(6.6, width - 2), 'Rampe 3', ['Fertig fliegt weiter als perfekt.', 'Rückflug im Preis enthalten.']);
    sign.position.set(0, -1.454, (front + back) / 2);
    return sign;
  }

  Studio.rocketParts = { PAINT, STEPS, createLayout, createPad, createLaunchTable, createBoard, createRocket, createMoon, createStartKey, createBackText, createUnderside };
})();
