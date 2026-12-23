/*
 * Bauteile rund um den Koffer: Bahnsteig, Koffer mit Deckel, Adressen, Schloss und Handgepäck.
 * Vorn ist +z. Der Bahnsteig liegt bei y = 0.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, shapes } = Studio;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, orientPrint, createPlayKey } = kit;
  const { block, box, rod, disc, wire, label, FRONT, DOWN, RIGHT } = shapes;

  const PAINT = { platform: '#2c6470', leather: '#d2622f', lining: '#f3dfb6', strap: '#7a3520', brass: '#f3bd2e', paper: '#fff6e3', crate: '#8d5a3a' };
  const CASE = { width: 6.6, depth: 3.5, base: 1.15, lid: 0.78, wall: 0.2, floor: 0.48 };
  const HEIGHT = 1.1; // Bahnsteig
  const PEDESTAL = 0.52;

  /** `addresses`: wo die Stücke zuhause stehen. `slots`: ihre Plätze im Koffer, von dessen Mitte aus. */
  function createLayout(isPortrait) {
    const slots = { drums: { x: -2.05, z: 0.1 }, choir: { x: 0, z: 0.1 }, voice: { x: 1.95, z: 0.1 } };
    if (isPortrait) {
      return {
        isPortrait, width: 10, front: 5.4, back: -4.5, slots,
        case: { x: 0, z: -2.3 }, play: { x: 3.7, z: 4.3, size: 1.25 }, bag: { x: 1.25, z: 4.6, size: 0.72 },
        addresses: { drums: { x: -3.7, z: 1.9 }, choir: { x: -1.25, z: 1.9 }, voice: { x: 1.25, z: 1.9 }, plugin: { x: 3.7, z: 1.9 } },
      };
    }
    return {
      isPortrait, width: 16, front: 3.3, back: -3.2, slots,
      case: { x: 0, z: -0.6 }, play: { x: 6.7, z: 1.95, size: 1.3 }, bag: { x: 3.3, z: 2.35, size: 1 },
      addresses: { drums: { x: -4.55, z: 1.5 }, choir: { x: -6.6, z: -1.2 }, voice: { x: 4.6, z: -1.2 }, plugin: { x: 6.75, z: -1.2 } },
    };
  }

  /* ---------- Bahnsteig ---------- */

  function createPlatform({ width, front, back }) {
    const depth = front - back;
    const z = (front + back) / 2;
    const surface = createMaterial(PAINT.platform, { roughness: 0.65 });
    return [
      createSolid(roundedBox(width, HEIGHT, depth, 0.6, 0.12), surface, { z }),
      createSolid(roundedBox(width - 0.5, 0.4, depth - 0.5, 0.5, 0.05), createMaterial(COLORS.base, { roughness: 0.9 }), { y: -1.05, z }),
    ];
  }

  /** Ortsschild an der Vorderkante. Es gibt eins je Ziel, sichtbar ist immer nur das aktuelle. */
  function createSigns({ width, front }, texts) {
    return new Map(texts.map((text) => {
      const print = label(Math.min(width - 1.4, 8.6), 0.72, text, COLORS.ink, { x: 0, y: -0.56, z: front + 0.008 });
      return [text, print];
    }));
  }

  /** Holzkiste mit dem Namen des Ordners. Der Zettel erscheint, wenn dort nichts mehr liegt. */
  function createAddress({ address }, { x, z }) {
    const root = new THREE.Group();
    root.position.set(x, 0, z);
    const wood = createMaterial(PAINT.crate, { roughness: 0.75, clearcoat: 0.1 });
    const crate = block(1.95, PEDESTAL, 1.65, wood, { y: PEDESTAL }, 0.08);
    const note = new THREE.Group();
    note.position.y = PEDESTAL;
    note.add(block(0.98, 1.16, 0.07, createMaterial(PAINT.paper, { roughness: 0.9, clearcoat: 0 }), { y: 1.2 }, 0.05),
      label(0.9, 0.86, '?', '#c23c12', { y: 0.72, z: 0.04 }), label(0.9, 0.26, 'fehlt', COLORS.darkInk, { y: 0.24, z: 0.04 }));
    root.add(crate, label(1.8, 0.4, address, COLORS.ink, { y: PEDESTAL / 2, z: 0.832 }), note);
    return { root, crate, note };
  }

  /* ---------- Koffer ---------- */

  /** Schale aus Boden und vier Wänden. `top` ist die offene Kante. */
  function createShell(height, isLid) {
    const { width, depth, wall } = CASE;
    const leather = createMaterial(PAINT.leather, { roughness: 0.55 });
    const lining = createMaterial(PAINT.lining, { roughness: 0.95, clearcoat: 0 });
    const brass = createMaterial(PAINT.brass, { roughness: 0.3 });
    const floorTop = isLid ? height : wall;
    const wallTop = isLid ? height - 0.02 : height;
    const inner = isLid ? height - wall - 0.02 : CASE.floor;
    const corners = [-1, 1].flatMap((sideX) => [-1, 1].map((sideZ) => block(
      0.72, 0.46, 0.72, brass, { x: sideX * (width / 2 - 0.3), y: isLid ? height + 0.04 : 0.4, z: sideZ * (depth / 2 - 0.3) }, 0.16)));
    const group = new THREE.Group();
    group.add(
      block(width, wall, depth, leather, { y: floorTop }, 0.22),
      box(width - 2 * wall, 0.02, depth - 2 * wall, lining, { y: inner }),
      ...[-1, 1].flatMap((side) => [
        block(width, height, wall, leather, { y: wallTop, z: side * (depth / 2 - wall / 2) }, 0.08),
        block(wall, height, depth, leather, { x: side * (width / 2 - wall / 2), y: wallTop }, 0.08),
        box(width - 2 * wall, height - wall, 0.03, lining, { y: isLid ? (height - wall) / 2 : (height + wall) / 2, z: side * (depth / 2 - wall - 0.015) }),
        box(0.03, height - wall, depth - 2 * wall, lining, { x: side * (width / 2 - wall - 0.015), y: isLid ? (height - wall) / 2 : (height + wall) / 2 }),
      ]),
      ...corners,
    );
    return group;
  }

  /** Blatt im Deckel: Die Projektdatei ist immer dabei. Gezeichnet sind ein paar Noten. */
  function createProjectSheet() {
    const width = 3.3;
    const height = 2.2;
    const sheet = new THREE.Group();
    const paper = createSolid(roundedBox(width, 0.05, height, 0.08, 0.02), createMaterial(PAINT.paper, { roughness: 0.9, clearcoat: 0 }));
    const print = createPrint(width, height, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      printText(pen, 'Projektdatei .flp', -width / 2 + 0.2, -height / 2 + 0.46, 0.36, { weight: 850, maxWidth: width - 0.4 });
      printText(pen, 'Noten, Einstellungen, Adressen', -width / 2 + 0.2, height / 2 - 0.2, 0.22, { maxWidth: width - 0.4 });
      const colors = ['#ee6a34', '#8fbcd6', '#e9ab22'];
      [[0, 0], [1, 1], [2, 2], [3, 1], [4, 3], [5, 2], [6, 4], [7, 3], [8, 4], [9, 2]].forEach(([column, row]) => {
        pen.fillStyle = colors[(column + row) % colors.length];
        pen.beginPath();
        pen.roundRect(-width / 2 + 0.2 + column * 0.29, 0.42 - row * 0.2, 0.26, 0.16, 0.03);
        pen.fill();
      });
    });
    print.position.y = 0.004;
    sheet.add(paper, print);
    return sheet;
  }

  /** Aufkleber auf der Außenseite des Deckels. Zu sehen von hinten oder bei geschlossenem Koffer. */
  function createStickers() {
    const { width, depth } = CASE;
    const stickers = [['WAV', '#8fbcd6', -2.2, -0.75, -0.12], ['24 Bit', '#a9d6bf', 2.1, 0.75, 0.14], ['_2', '#e9ab22', 2.25, -0.8, 0.1], ['Final', '#efa3a6', -2.15, 0.8, 0.08], ['Final 2', '#fff6e3', 0, 0, -0.06]];
    return createPrint(width - 0.8, depth - 0.7, (pen) => stickers.forEach(([text, color, x, z, turn]) => {
      pen.save();
      pen.translate(x, z);
      pen.rotate(turn);
      pen.fillStyle = color;
      pen.beginPath();
      pen.roundRect(-0.72, -0.36, 1.44, 0.72, 0.16);
      pen.fill();
      pen.fillStyle = COLORS.darkInk;
      printText(pen, text, 0, 0.17, 0.48, { weight: 850, align: 'center', maxWidth: 1.2 });
      pen.restore();
    }));
  }

  function createPadlock() {
    const brass = createMaterial(PAINT.brass, { roughness: 0.25 });
    const lock = new THREE.Group();
    lock.add(
      block(1.05, 0.86, 0.34, brass, { y: 0 }, 0.14),
      wire([[-0.3, -0.06, 0], [-0.3, 0.3, 0], [0, 0.56, 0], [0.3, 0.3, 0], [0.3, -0.06, 0]], 0.085, createMaterial('#a39da6', { roughness: 0.25, metalness: 0.5 }), { isSmooth: true }),
      disc(0.13, 0.05, createMaterial(COLORS.darkInk), { y: -0.36, z: 0.18 }), box(0.09, 0.26, 0.05, createMaterial(COLORS.darkInk), { y: -0.52, z: 0.18 }),
    );
    return lock;
  }

  function createSuitcase({ x, z }) {
    const { width, depth, base } = CASE;
    const front = depth / 2;
    const strap = createMaterial(PAINT.strap, { roughness: 0.6 });
    const root = new THREE.Group();
    root.position.set(x, 0, z);
    const bottom = createShell(base, false);
    // Der Deckel dreht sich um die hintere Kante. Sein Inhalt sitzt darum um eine halbe Tiefe nach vorn versetzt.
    const lid = new THREE.Group();
    lid.position.set(0, base, -front);
    const cover = createShell(CASE.lid, true);
    const sheet = createProjectSheet();
    orientPrint(sheet, RIGHT, DOWN, new THREE.Vector3(0, 0, -1));
    sheet.position.y = CASE.lid - CASE.wall - 0.09;
    const stickers = createStickers();
    stickers.position.y = CASE.lid + 0.006;
    orientPrint(stickers, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), FRONT);
    const straps = [-2.2, 2.2].map((at) => box(0.34, CASE.lid, 0.04, strap, { x: at, y: CASE.lid / 2, z: front + 0.02 }));
    cover.add(sheet, stickers, ...straps);
    cover.position.z = front;
    lid.add(cover);
    const handle = wire([[-0.75, 0.86, front], [-0.68, 0.86, front + 0.3], [0, 0.86, front + 0.36], [0.68, 0.86, front + 0.3], [0.75, 0.86, front]], 0.1, strap, { isSmooth: true });
    const lock = createPadlock();
    lock.position.set(0, base + 0.34, front + 0.24);
    lock.scale.setScalar(0.85);
    root.add(bottom, lid, handle, lock, ...[-2.2, 2.2].map((at) => box(0.34, base - 0.1, 0.04, strap, { x: at, y: base / 2, z: front + 0.02 })));
    const targets = [];
    root.traverse((node) => {
      if (!node.isMesh || node === sheet) return;
      node.userData = { action: 'travel', gesture: 'tap' };
      targets.push(node);
    });
    sheet.children.forEach((node) => { node.userData = { action: 'project', gesture: 'tap' }; });
    return { root, lid, lock, sheet, targets, tagAt: { y: 0.38, z: front + 0.07 } };
  }

  /** Gepäckanhänger mit dem Namen deines Songs. */
  function createTag(text) {
    const width = 2.7;
    const tag = new THREE.Group();
    tag.add(
      block(width, 0.52, 0.07, createMaterial(PAINT.paper, { roughness: 0.8 }), { y: 0.26 }, 0.12),
      label(width - 0.2, 0.44, text, COLORS.darkInk, { z: 0.04 }),
    );
    return tag;
  }

  /* ---------- Handgepäck und Startknopf ---------- */

  function createBag({ x, z }) {
    const root = new THREE.Group();
    root.position.set(x, 0, z);
    const rose = createMaterial('#efa3a6', { roughness: 0.6 });
    root.add(
      block(1.7, 1.05, 0.72, rose, { y: 1.05 }, 0.2), box(1.72, 0.07, 0.74, createMaterial(PAINT.strap), { y: 0.72 }),
      wire([[-0.4, 1, 0], [-0.36, 1.4, 0], [0, 1.55, 0], [0.36, 1.4, 0], [0.4, 1, 0]], 0.07, createMaterial(PAINT.strap), { isSmooth: true }),
      label(1.4, 0.56, 'WAV', COLORS.darkInk, { y: 0.36, z: 0.364 }),
    );
    const targets = root.children.filter((node) => node.isMesh);
    targets.forEach((node) => { node.userData = { action: 'export', gesture: 'tap' }; });
    return { root, targets };
  }

  function createStartKey({ x, z, size }) {
    const key = createPlayKey(size);
    key.root.position.set(x, 0, z);
    key.cap.userData = { action: 'play', gesture: 'press' };
    key.press = 0;
    return key;
  }

  /* ---------- Rückseite und Boden ---------- */

  function createBackText({ width, back }) {
    const print = kit.createBackPrint(width, back, 'Projekte organisieren', 'Bitte nicht unbeaufsichtigt lassen.', COLORS.ink);
    print.position.z = back - 0.008;
    return print;
  }

  function createUnderside({ width, front, back }) {
    const plate = kit.createNameplate(Math.min(6.6, width - 2), 'Gleis 2', ['Ein Koffer pro Song.', 'Für verlorene Samples haftet der Fahrgast.']);
    plate.position.set(0, -1.454, (front + back) / 2);
    return plate;
  }

  Studio.caseParts = {
    CASE, PEDESTAL, createLayout, createPlatform, createSigns, createAddress, createSuitcase, createTag, createBag, createStartKey, createBackText, createUnderside,
  };
})();
