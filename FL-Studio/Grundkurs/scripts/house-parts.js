/*
 * Bauteile des Hauses: Grundstück, Mauern, Dach, Rollläden, Uhr, Tür mit Paket und Startknopf.
 * Vorn ist +z. Der Boden des Gartens liegt bei y = 0.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, shapes } = Studio;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, orientPrint, createPlayKey } = kit;
  const { block, box, ball, egg, rod, disc, plate, polygon, label, pivot, FRONT, DOWN, RIGHT } = shapes;

  const PAINT = { wall: '#2f837c', roof: '#d9423f', lawn: '#6f9f4f', path: '#e5cfa0', frame: '#f6ecd6', wood: '#a9672f', chimney: '#b5482f' };
  const DEPTH = { back: -3.5, room: -2.75, slats: -0.78, wall: -0.7, face: -0.36 };
  const SLATS = 7;
  const LAYER = { shown: 0, hidden: 1 };
  const BAND = 0.62; // Mauer zwischen zwei Etagen, dort hängen die Schilder

  /** `house`: linke und rechte Außenwand, Traufe und First. `rooms`: Fenster als linke untere Ecke mit Breite und Höhe. */
  function createLayout(isPortrait) {
    if (isPortrait) {
      return {
        isPortrait, width: 10, front: 2.6, back: -4,
        house: { left: -4.8, right: 2.4, eave: 10.35, ridge: 12.9 },
        rooms: {
          piano: { x: -4.4, y: 0.45, width: 3.5, height: 2.55 }, mixer: { x: -0.5, y: 0.45, width: 2.5, height: 2.55 },
          browser: { x: -4.4, y: 3.7, width: 2.6, height: 2.55 }, rack: { x: -1.4, y: 3.7, width: 3.4, height: 2.55 },
          playlist: { x: -4.4, y: 6.95, width: 6.4, height: 2.55 },
        },
        clock: { x: -1.2, y: 11.05, radius: 0.85 }, chimney: { x: 1.3, y: 12.9 }, porch: { x: 3.55, width: 2.3 }, play: { x: 2.15, size: 1.25 }, bushes: [-4.2, -0.9],
      };
    }
    return {
      isPortrait, width: 15.4, front: 2.6, back: -4,
      house: { left: -7.3, right: 4.3, eave: 7.1, ridge: 9.9 },
      rooms: {
        rack: { x: -6.9, y: 0.45, width: 3.6, height: 2.5 }, piano: { x: -2.9, y: 0.45, width: 3.8, height: 2.5 }, mixer: { x: 1.3, y: 0.45, width: 2.6, height: 2.5 },
        browser: { x: -6.9, y: 3.7, width: 3.1, height: 2.5 }, playlist: { x: -3.4, y: 3.7, width: 7.3, height: 2.5 },
      },
      clock: { x: -1.5, y: 7.95, radius: 0.92 }, chimney: { x: 1.9, y: 9.7 }, porch: { x: 5.8, width: 2.7 }, play: { x: 4.75, size: 1.15 }, bushes: [-6.9, -3.3, 0.6],
    };
  }

  /* ---------- Grundstück und Mauern ---------- */

  function createGround({ width, front, back, porch }) {
    const depth = front - back;
    const middle = (front + back) / 2;
    const group = new THREE.Group();
    group.add(
      createSolid(roundedBox(width, 1.1, depth, 0.7, 0.14), createMaterial(PAINT.lawn, { roughness: 0.8, clearcoat: 0.1 }), { z: middle }),
      createSolid(roundedBox(width - 0.5, 0.4, depth - 0.5, 0.5, 0.05), createMaterial(COLORS.base, { roughness: 0.9 }), { y: -1.05, z: middle }),
      ...[0.1, 0.95, 1.8].map((z, index) => block(1.2, 0.08, 0.66, createMaterial(PAINT.path, { roughness: 0.8 }), { x: porch.x + (index % 2 ? 0.12 : -0.08), y: 0.06, z }, 0.24)),
    );
    return group;
  }

  /** Vorderwand mit Giebel als eine Platte, die Fenster sind ausgeschnitten. */
  function createFacade({ house, rooms }) {
    const { left, right, eave, ridge } = house;
    const outline = polygon([left, 0], [right, 0], [right, eave], [(left + right) / 2, ridge], [left, eave]);
    Object.values(rooms).forEach(({ x, y, width, height }) => {
      outline.holes.push(polygon([x, y], [x, y + height], [x + width, y + height], [x + width, y]));
    });
    return plate(outline, DEPTH.face - DEPTH.wall, createMaterial(PAINT.wall, { roughness: 0.6 }), { z: DEPTH.face });
  }

  function createFrame({ x, y, width, height }) {
    const surface = createMaterial(PAINT.frame);
    const middle = { x: x + width / 2, z: DEPTH.face + 0.02 };
    return [
      box(width + 0.2, 0.1, 0.12, surface, { ...middle, y: y + height + 0.05 }),
      box(0.1, height, 0.12, surface, { ...middle, x: x - 0.05, y: y + height / 2 }),
      box(0.1, height, 0.12, surface, { ...middle, x: x + width + 0.05, y: y + height / 2 }),
      block(width + 0.34, 0.13, 0.34, surface, { ...middle, y: y + 0.03, z: DEPTH.face + 0.08 }, 0.05),
    ];
  }

  function createShell(layout) {
    const { house, rooms } = layout;
    const { left, right, eave, ridge } = house;
    const width = right - left;
    const center = (left + right) / 2;
    const depth = DEPTH.wall - DEPTH.back;
    const wall = createMaterial(PAINT.wall, { roughness: 0.6 });
    const roof = createMaterial(PAINT.roof, { roughness: 0.5 });
    const gable = polygon([left, 0], [right, 0], [right, eave], [center, ridge], [left, eave]);
    const group = new THREE.Group();
    group.add(
      createFacade(layout),
      plate(gable, 0.3, wall, { z: DEPTH.back + 0.3 }),
      ...[left + 0.15, right - 0.15].map((x) => box(0.3, eave, depth, wall, { x, y: eave / 2, z: DEPTH.back + depth / 2 })),
      ...Object.values(rooms).flatMap(createFrame),
      ...createRoof(layout, roof),
      createChimney(layout.chimney),
    );
    return group;
  }

  function createRoof({ house }, surface) {
    const { left, right, eave, ridge } = house;
    const center = (left + right) / 2;
    const run = (right - left) / 2 + 0.55;
    const slope = Math.atan2(ridge - eave, (right - left) / 2);
    const length = run / Math.cos(slope);
    const depth = DEPTH.face - DEPTH.back + 0.7;
    return [-1, 1].map((side) => {
      const panel = block(length, 0.24, depth, surface, {}, 0.08);
      panel.rotation.z = -side * slope;
      panel.position.set(center + (side * run) / 2, ridge + 0.26 - (run * Math.tan(slope)) / 2, (DEPTH.face + DEPTH.back) / 2 + 0.05);
      return panel;
    });
  }

  function createChimney({ x, y }) {
    const group = new THREE.Group();
    group.add(
      block(0.9, 2, 0.9, createMaterial(PAINT.chimney, { roughness: 0.8 }), { x, y, z: -2 }, 0.06),
      block(1.12, 0.22, 1.12, createMaterial(PAINT.frame), { x, y: y + 0.16, z: -2 }, 0.06),
    );
    return group;
  }

  /** Weicher Rauch aus Kugeln, der mit jedem Schlag aufsteigt. */
  function createSmoke({ x, y }, count) {
    const surface = createMaterial('#fff6e3', { roughness: 1, clearcoat: 0 });
    return Array.from({ length: count }, () => {
      const puff = ball(0.36, surface, { x, y, z: -2 });
      puff.visible = false;
      return { mesh: puff, age: Infinity, base: { x, y: y + 0.2 } };
    });
  }

  /* ---------- Fenster ---------- */

  function createSign(room, { x, y, width, height }) {
    const isLong = room.name === 'browser';
    const cap = isLong ? 'Alt F8' : room.cap.mac; // auf Mac-Tastaturen steht auf Option auch „alt“
    const tag = isLong ? 1.14 : 0.74;
    const print = createPrint(width, BAND - 0.12, (pen) => {
      pen.fillStyle = room.color;
      pen.beginPath();
      pen.roundRect(-width / 2, -0.23, tag, 0.46, 0.09);
      pen.fill();
      pen.fillStyle = COLORS.darkInk;
      printText(pen, cap, -width / 2 + tag / 2, 0.12, 0.33, { weight: 850, align: 'center', maxWidth: tag - 0.14 });
      pen.fillStyle = COLORS.ink;
      printText(pen, room.title, -width / 2 + tag + 0.16, 0.14, 0.42, { weight: 800, maxWidth: width - tag - 0.2 });
    });
    orientPrint(print, RIGHT, FRONT, DOWN);
    print.position.set(x + width / 2, y + height + 0.4, DEPTH.face + 0.012);
    return print;
  }

  /** Rollladen aus Lamellen. `lift` von 0 bis 1 zieht ihn hoch, oben verschwinden die Lamellen im Kasten. */
  function createShutter(room, { x, y, width, height }) {
    const surface = createMaterial(room.color, { roughness: 0.55 });
    const pitch = height / SLATS;
    const root = new THREE.Group();
    const slats = Array.from({ length: SLATS }, (_, index) => {
      const slat = block(width + 0.08, pitch - 0.05, 0.1, surface, { x: x + width / 2, z: DEPTH.slats }, 0.04);
      slat.userData = { action: 'window', name: room.name, gesture: 'tap' };
      root.add(slat);
      return { mesh: slat, rest: y + (index + 1) * pitch - 0.02 };
    });
    return {
      root, targets: slats.map(({ mesh }) => mesh),
      move(lift) {
        slats.forEach(({ mesh, rest }) => {
          mesh.position.y = rest + lift * height;
          // Andere Ebene statt `visible`: Unsichtbares fängt sonst Klicks auf das Fenster darüber ab.
          mesh.layers.set(mesh.position.y < y + height + 0.08 ? LAYER.shown : LAYER.hidden);
        });
      },
    };
  }

  /* ---------- Uhr, Tür, Startknopf ---------- */

  /** Turmuhr mit vier Ziffern: Eine Umdrehung ist ein Takt. */
  function createClockTower({ x, y, radius }) {
    const root = new THREE.Group();
    root.position.set(x, y, DEPTH.face);
    const face = disc(radius, 0.16, createMaterial('#fff6e3', { roughness: 0.35 }), { z: 0.08 });
    const rim = createSolid(new THREE.TorusGeometry(radius, 0.09, 12, 48), createMaterial(COLORS.play), { z: 0.14 });
    const print = createPrint(radius * 2, radius * 2, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      ['1', '2', '3', '4'].forEach((digit, index) => {
        const angle = (index * Math.PI) / 2;
        printText(pen, digit, Math.sin(angle) * radius * 0.7, -Math.cos(angle) * radius * 0.7 + radius * 0.17, radius * 0.48, { weight: 850, align: 'center' });
      });
      for (let tick = 0; tick < 16; tick++) {
        if (tick % 4 === 0) continue;
        pen.save();
        pen.rotate((tick * Math.PI) / 8);
        pen.fillRect(-0.018, -radius * 0.88, 0.036, radius * 0.16);
        pen.restore();
      }
    });
    orientPrint(print, RIGHT, FRONT, DOWN);
    print.position.z = 0.165;
    const hand = new THREE.Group();
    hand.position.z = 0.2;
    hand.add(box(0.09, radius * 0.62, 0.05, createMaterial(PAINT.roof), { y: radius * 0.26 }), disc(0.11, 0.09, createMaterial(COLORS.darkInk), {}));
    root.add(face, rim, print, hand);
    const targets = [face, rim, ...hand.children];
    targets.forEach((node) => { node.userData = { action: 'tempo', gesture: 'dial' }; });
    return { root, hand, targets };
  }

  /** Paket mit Schleife: der fertige Song. */
  function createParcel() {
    const paper = createMaterial('#c98a4b', { roughness: 0.8, clearcoat: 0 });
    const ribbon = createMaterial(PAINT.roof);
    const root = new THREE.Group();
    root.add(
      block(0.95, 0.66, 0.72, paper, { y: 0.66 }, 0.05),
      box(0.16, 0.68, 0.74, ribbon, { y: 0.34 }), box(0.97, 0.68, 0.14, ribbon, { y: 0.34 }),
      ...[-1, 1].map((side) => {
        const loop = egg([0.2, 0.1, 0.1], ribbon, { x: side * 0.17, y: 0.76 });
        loop.rotation.z = side * 0.5;
        return loop;
      }),
    );
    root.traverse((node) => { node.userData = { action: 'export', gesture: 'tap' }; });
    return root;
  }

  /** Anbau mit Tür. Dort verlässt der fertige Song das Haus. */
  function createPorch({ porch }) {
    const { x, width } = porch;
    const height = 3.3;
    const wall = createMaterial('#efe0bd', { roughness: 0.7 });
    const root = new THREE.Group();
    const doorWidth = 1.35;
    const doorHeight = 2.35;
    const hinge = pivot({ x: x - doorWidth / 2, y: 0, z: DEPTH.face + 0.02 },
      block(doorWidth, doorHeight, 0.14, createMaterial(COLORS.play), { x, y: doorHeight, z: DEPTH.face + 0.02 }, 0.06),
      ball(0.09, createMaterial(COLORS.darkInk), { x: x + doorWidth * 0.34, y: 1.1, z: DEPTH.face + 0.14 }));
    const awning = block(width + 0.35, 0.16, 1.5, createMaterial(PAINT.roof), {}, 0.06);
    awning.position.set(x, height + 0.12, DEPTH.face + 0.25);
    awning.rotation.x = 0.2;
    const frontWall = polygon([x - width / 2, 0], [x + width / 2, 0], [x + width / 2, height], [x - width / 2, height]);
    frontWall.holes.push(polygon([x - doorWidth / 2, 0], [x - doorWidth / 2, doorHeight], [x + doorWidth / 2, doorHeight], [x + doorWidth / 2, 0]));
    root.add(
      plate(frontWall, 0.2, wall, { z: DEPTH.face }),
      box(width, height, 0.2, wall, { x, y: height / 2, z: -2.6 }),
      box(0.2, height, 2.1, wall, { x: x + width / 2 - 0.1, y: height / 2, z: -1.6 }),
      box(width, 0.14, 2.9, wall, { x, y: height, z: -1.5 }),
      box(width - 0.2, height - 0.1, 0.1, createMaterial('#4a2f3f', { roughness: 0.9 }), { x, y: height / 2, z: -2.4 }),
      label(width - 0.3, 0.5, 'Export', COLORS.darkInk, { x, y: 2.72, z: DEPTH.face + 0.012 }),
      awning, hinge,
    );
    const parcel = createParcel();
    root.add(parcel);
    const targets = [...hinge.children, ...parcel.children];
    hinge.children.forEach((node) => { node.userData = { action: 'export', gesture: 'tap' }; });
    return { root, hinge, parcel, targets, path: { x, inside: -1.7, outside: 0.55 } };
  }

  /** Startknopf auf einem schrägen Pult, damit man ihn von vorn sieht. */
  function createStartDesk({ play }) {
    const root = new THREE.Group();
    root.position.set(play.x, 0, 1.45);
    const desk = polygon([-0.85, 0], [0.75, 0], [0.75, 0.35], [-0.45, 1.25], [-0.85, 1.25]);
    const body = plate(desk, play.size + 0.5, createMaterial(COLORS.body), { z: (play.size + 0.5) / 2 });
    const turned = new THREE.Group();
    turned.rotation.y = -Math.PI / 2; // Schräge nach vorn
    turned.add(body);
    const key = createPlayKey(play.size);
    const slope = Math.atan2(0.9, 1.2);
    key.root.rotation.x = slope;
    key.root.position.set(0, 0.82, 0.17);
    key.cap.userData = { action: 'play', gesture: 'press' };
    key.press = 0;
    root.add(turned, key.root);
    return { root, key, blocker: body };
  }

  function createBushes(xs) {
    const leaves = createMaterial('#3f7a4d', { roughness: 0.9, clearcoat: 0 });
    return xs.flatMap((x) => [egg([0.42, 0.34, 0.36], leaves, { x, y: 0.2, z: 0.3 }), egg([0.3, 0.26, 0.28], leaves, { x: x + 0.38, y: 0.15, z: 0.45 })]);
  }

  /* ---------- Rückseite und Boden ---------- */

  function createBackDoor({ house, isPortrait }) {
    const width = (house.right - house.left) * 0.86;
    const print = createPrint(width, 2.4, (pen) => {
      pen.fillStyle = COLORS.ink;
      printText(pen, 'Grundkurs', 0, 0.2, 1.9, { weight: 900, align: 'center', maxWidth: width });
      printText(pen, 'Hier hinten gibt es nichts zu hören.', 0, 0.95, 0.42, { align: 'center', maxWidth: width });
    });
    orientPrint(print, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), DOWN);
    print.position.set((house.left + house.right) / 2, isPortrait ? 6 : 4, DEPTH.back - 0.04);
    return print;
  }

  function createUnderside({ width, front, back }) {
    const nameplate = kit.createNameplate(Math.min(6.6, width - 2), 'Haus Nr. 1', ['Fünf Fenster, eine Tür, sehr hellhörig.', 'Heizung läuft über den Sequencer.']);
    nameplate.position.set(0, -1.454, (front + back) / 2);
    return nameplate;
  }

  Studio.houseParts = {
    DEPTH, PAINT, createLayout, createGround, createShell, createSmoke, createSign, createShutter, createClockTower, createPorch, createStartDesk, createBushes, createBackDoor, createUnderside,
  };
})();
