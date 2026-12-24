/* Bauteile des Steckturms: Brett mit Podien, Stab, Trommel, Bassbauch, Tasten, Kopf und Krümel. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { towerMap, stemParts } = Studio;
  const { COLORS, createMaterial, createSolid, createNameplate } = Studio.kit;
  const { block, ball, egg, rod, disc, wire, createEyes, label } = Studio.shapes;

  const FLOOR = -1.7;
  const BOARD = { width: 15, depth: 5, height: 0.42 };
  const TOP = FLOOR + BOARD.height;
  const SOCKET = { radius: 1.5, height: 0.26 };
  const POLE = { radius: 0.11, knob: 0.24 };
  const BONE = '#fff6e3';

  const drum = (top, bottom, height, surface, y) => createSolid(new THREE.CylinderGeometry(top, bottom, height, 64), surface, { y });

  /** Runder Körper mit weichen Kanten. `y` ist die Unterseite. */
  function cushion(radius, height, surface, y = 0) {
    const edge = height * 0.42;
    const points = [new THREE.Vector2(0, 0)];
    for (let i = 0; i <= 10; i++) {
      const angle = (i / 10) * (Math.PI / 2);
      points.push(new THREE.Vector2(radius - edge + Math.sin(angle) * edge, edge - Math.cos(angle) * edge));
    }
    for (let i = 0; i <= 10; i++) {
      const angle = (i / 10) * (Math.PI / 2);
      points.push(new THREE.Vector2(radius - edge + Math.cos(angle) * edge, height - edge + Math.sin(angle) * edge));
    }
    points.push(new THREE.Vector2(0, height));
    return createSolid(new THREE.LatheGeometry(points, 64), surface, { y });
  }

  function ringAt(radius, thickness, surface, y) {
    const mesh = createSolid(new THREE.TorusGeometry(radius, thickness, 16, 64), surface, { y });
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  }

  /* ---------- Brett ---------- */

  function createBoard() {
    const wood = createMaterial('#3a2233', { roughness: 0.6 });
    const step = createMaterial('#49303f', { roughness: 0.7 });
    const bone = createMaterial(COLORS.ink, { roughness: 0.4, clearcoat: 0.6 });
    const nameplate = createNameplate(9, 'Kopf hoch', ['Zwei Songs, acht Teile', 'Was auf dem Turm steckt, ist zu hören']);
    nameplate.position.y = FLOOR - 0.004;
    const shelves = stemParts.songs.map(({ side, title, color }) => {
      const x = side === 'a' ? -4.65 : 4.65;
      const name = label(4.2, 0.4, title, color, { x, y: FLOOR + BOARD.height / 2 + 0.01, z: BOARD.depth / 2 + 0.006 });
      const { map } = name.material;
      Object.assign(name.material, { emissive: new THREE.Color('#ffffff'), emissiveMap: map, emissiveIntensity: 0.6 }); // schaut nach vorn, bekommt also wenig Licht
      const shelf = new THREE.Group();
      shelf.add(block(5.2, towerMap.PODIUM, 2.2, step, { x, y: TOP + towerMap.PODIUM, z: -1.3 }), name);
      return shelf;
    });
    return [
      block(BOARD.width, BOARD.height, BOARD.depth, wood, { y: TOP }, 0.7),
      drum(SOCKET.radius, SOCKET.radius + 0.12, SOCKET.height, bone, TOP + SOCKET.height / 2),
      ...shelves, nameplate,
    ];
  }

  /** Der Stab wächst mit dem Turm. `setHeight` nennt die Länge über dem Sockel. */
  function createPole() {
    const metal = createMaterial('#c9b79a', { roughness: 0.25, metalness: 0.7 });
    const root = new THREE.Group();
    const stick = rod(POLE.radius, 1, metal, {});
    const knob = ball(POLE.knob, createMaterial('#e2574c', { roughness: 0.3, clearcoat: 1 }), {});
    root.position.y = TOP + SOCKET.height;
    root.add(stick, knob);
    return {
      root,
      setHeight(height) {
        stick.scale.y = height;
        stick.position.y = height / 2;
        knob.position.y = height;
      },
    };
  }

  /* ---------- Die vier Teile. Ursprung ist die Mitte der Unterseite ---------- */

  const shade = (color, amount) => `#${new THREE.Color(color).lerp(new THREE.Color(amount < 0 ? '#2b1a26' : '#fff6e3'), Math.abs(amount)).getHexString()}`;

  /** Trommel mit Reifen, Schnüren und zwei Füßen. */
  function createDrum(color) {
    const skin = createMaterial(color, { roughness: 0.45, clearcoat: 0.4 });
    const bone = createMaterial(BONE, { roughness: 0.4 });
    const dark = createMaterial(COLORS.darkInk, { roughness: 0.5 });
    const group = new THREE.Group();
    const laces = Array.from({ length: 25 }, (_, index) => {
      const angle = (index / 24) * Math.PI * 2;
      return [Math.sin(angle) * 1.03, index % 2 ? 0.26 : 0.92, Math.cos(angle) * 1.03];
    });
    const head = drum(1, 1, 0.05, bone, 1.09);
    group.add(
      drum(1, 1, 0.86, skin, 0.6), ringAt(1.01, 0.08, bone, 1.02), ringAt(1.01, 0.08, bone, 0.18), wire(laces, 0.022, bone), head,
      egg([0.34, 0.16, 0.46], dark, { x: -0.44, y: 0.15, z: 0.86 }), egg([0.34, 0.16, 0.46], dark, { x: 0.44, y: 0.15, z: 0.86 }),
    );
    return { group, react(level) { group.scale.set(1 + level * 0.05, 1 - level * 0.09, 1 + level * 0.05); } };
  }

  /** Runder Bauch mit einem Lautsprecher, dessen Membran sich vorwölbt. */
  function createBelly(color) {
    const group = new THREE.Group();
    const cone = new THREE.Group();
    cone.position.set(0, 0.46, 1.02);
    cone.add(
      disc(0.34, 0.12, createMaterial('#5b4152', { roughness: 0.8 }), {}),
      egg([0.18, 0.18, 0.12], createMaterial(COLORS.darkInk, { roughness: 0.3, clearcoat: 1 }), { z: 0.07 }),
    );
    group.add(
      cushion(1.14, 0.92, createMaterial(shade(color, -0.32), { roughness: 0.4, clearcoat: 0.5 })),
      disc(0.42, 0.22, createMaterial(BONE, { roughness: 0.4 }), { y: 0.46, z: 0.99 }), cone,
    );
    return {
      group,
      react(level) {
        group.scale.set(1 + level * 0.07, 1 - level * 0.04, 1 + level * 0.07);
        cone.position.z = 1.02 + level * 0.14;
      },
    };
  }

  /** Brustkorb mit Klaviertasten und zwei Armen. */
  function createKeys(color) {
    const skin = createMaterial(shade(color, 0.28), { roughness: 0.45, clearcoat: 0.4 });
    const white = createMaterial(BONE, { roughness: 0.25, clearcoat: 1 });
    const black = createMaterial(COLORS.darkInk, { roughness: 0.25, clearcoat: 1 });
    const group = new THREE.Group();
    group.add(cushion(1.02, 1.02, skin));
    const keys = [];
    const place = (mesh, angle, radius, y) => {
      mesh.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
      mesh.rotation.y = angle;
      group.add(mesh);
      return mesh;
    };
    for (let i = 0; i < 8; i++) {
      const angle = (i - 3.5) * 0.235;
      keys.push(place(createSolid(new THREE.BoxGeometry(0.215, 0.56, 0.1), white), angle, 1.01, 0.5));
      if (![2, 6, 7].includes(i)) place(createSolid(new THREE.BoxGeometry(0.12, 0.33, 0.1), black), angle + 0.1175, 1.06, 0.62);
    }
    const arms = [-1, 1].map((side) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.94, 0.74, 0);
      arm.add(rod(0.12, 0.72, skin, { y: -0.36 }), ball(0.2, skin, { y: -0.76 }));
      group.add(arm);
      return { arm, side };
    });
    return {
      group,
      react(level, { beat, isAwake }) {
        const wave = isAwake ? 1.25 + 0.45 * Math.sin(beat * Math.PI) : 0.3;
        arms.forEach(({ arm, side }) => { arm.rotation.z = side * wave; });
        const pressed = Math.floor(beat * 2) % keys.length;
        keys.forEach((key, index) => { key.scale.y = isAwake && level > 0.12 && (index === pressed || index === (pressed + 3) % keys.length) ? 0.88 : 1; });
        group.scale.y = 1 - level * 0.03;
      },
    };
  }

  const HATS = {
    a: (surface) => [egg([0.8, 0.4, 0.78], surface, { y: 1.3 }), block(1.1, 0.1, 0.66, surface, { y: 1.32, z: 0.78 })],
    b: (surface) => [egg([0.84, 0.5, 0.8], surface, { y: 1.18 }), ball(0.22, createMaterial(BONE), { y: 1.72 })],
  };

  /** Geschlossenes Auge: ein Bogen, der auf dem Gesicht liegt. */
  function createLid(x) {
    const lid = createSolid(new THREE.TorusGeometry(0.15, 0.03, 10, 24, Math.PI), createMaterial(COLORS.darkInk), { x, y: 0.92, z: 0.85 });
    lid.rotation.set(0.15, x * 0.9, Math.PI);
    return lid;
  }

  /** Kopf mit Augen und Mund. Er singt, solange er auf dem Turm steckt, und schläft daneben. */
  function createHead(color, side) {
    const group = new THREE.Group();
    const skin = createMaterial(color, { roughness: 0.5 });
    const eyes = createEyes(0.17, [[-0.3, 0.86, 0.78], [0.3, 0.86, 0.78]], [0, 0.1, 1]);
    const lids = [-0.3, 0.3].map((x) => createLid(x));
    const mouth = egg([0.2, 0.2, 0.07], createMaterial('#5a1420', { roughness: 0.6 }), { y: 0.45, z: 0.88 });
    group.add(egg([0.95, 0.8, 0.9], skin, { y: 0.76 }), ...eyes, ...lids, mouth, ...HATS[side](createMaterial('#3a2533', { roughness: 0.7 })));
    return {
      group,
      react(level, { isAwake }) {
        eyes.forEach((eye) => { eye.visible = isAwake; });
        lids.forEach((lid) => { lid.visible = !isAwake; });
        mouth.scale.set(0.13 + level * 0.13, 0.035 + level * 0.23, 0.07);
      },
    };
  }

  const BUILDERS = { drums: createDrum, bass: createBelly, music: createKeys, vocals: createHead };

  /** Ein Teil samt unsichtbarem Körper zum Antippen. */
  function createPart({ id, side, kind, color }) {
    const root = new THREE.Group();
    const { group, react } = BUILDERS[kind](color, side);
    const height = towerMap.HEIGHTS[kind];
    const body = createSolid(new THREE.CylinderGeometry(1.12, 1.12, height, 16), new THREE.MeshBasicMaterial(), { y: height / 2 });
    body.rotation.y = Math.PI / 16; // Eine Fläche nach vorn, sonst geht ein Strahl genau durch die Mitte zwischen zwei Flächen hindurch.
    body.visible = false; // Der Raycaster findet ihn trotzdem.
    body.userData = { action: 'part', gesture: 'tap', id };
    root.add(group, body);
    return { id, side, kind, root, body, react };
  }

  /** Krümel eines weggenommenen Teils rund um den Sockel. */
  function createCrumbs({ id, color }, index) {
    const surface = createMaterial(color, { roughness: 0.6 });
    const crumbs = Array.from({ length: 5 }, (_, number) => {
      const angle = (index * 5 + number) * 2.4; // goldener Winkel verteilt gleichmäßig
      const distance = 1.85 + ((number * 3 + index) % 5) * 0.12;
      const crumb = ball(0.07 + (number % 3) * 0.025, surface, { x: Math.sin(angle) * distance, y: TOP + 0.08, z: Math.cos(angle) * distance });
      return { mesh: crumb, offset: number / 5 + index / 8 };
    });
    return { id, crumbs };
  }

  Studio.towerParts = { TOP, BASE: TOP + SOCKET.height, BOARD, createBoard, createPole, createPart, createCrumbs };
})();
