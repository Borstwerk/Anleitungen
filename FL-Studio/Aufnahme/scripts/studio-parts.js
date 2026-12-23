/* Bauteile des Aufnahmestudios: Gebiss auf Schiene, Mikrofon, Popschutz, Schaumstoffwand und Pegelschreiber. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, shapes, booth, levelStrip } = Studio;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, createKey, canvasTexture } = kit;
  const { block, box, rod, wire, pivot } = shapes;

  const BODY_COLOR = '#4d9a9c';
  const FOAM = '#49303f';
  const STRIP = { columns: 240, pixels: 1200 };
  const KEY_COLORS = { foam: '#8d7384', filter: '#8fbcd6' };

  /** `rail` nennt den Weg des Mundes: `near` am Mikrofon, `far` am anderen Ende. */
  function createLayout(isPortrait) {
    return isPortrait ? {
      isPortrait, width: 11.4, back: -7.4, front: 7.2, keySize: 1.5,
      wall: { x: -0.2, z: -6.7, width: 10.4, height: 3 },
      rail: { z: -4.3, near: 2.35, far: -1.75 }, mic: { x: 3.1, z: -4.3 },
      paper: { x: -0.35, z: 0.55, width: 9.2, depth: 3.6, lean: 0.2 },
      foam: { x: -4.4, z: 5.1 }, filter: { x: -2.55, z: 5.1 }, gain: { x: 0.9, z: 5 }, play: { x: 4.2, z: 5.1 },
    } : {
      isPortrait, width: 17, back: -3.7, front: 3.3, keySize: 1.45,
      wall: { x: -3.5, z: -3.1, width: 9.2, height: 3 },
      rail: { z: -1.1, near: -0.95, far: -5.4 }, mic: { x: -0.2, z: -1.1 },
      paper: { x: 4.55, z: -1.25, width: 6.4, depth: 3.5, lean: 0.34 },
      foam: { x: -6.9, z: 2.05 }, filter: { x: -4.95, z: 2.05 }, gain: { x: 2.4, z: 1.95 }, play: { x: 7.1, z: 2.05 },
    };
  }

  /* ---------- Abstand auf der Schiene ---------- */

  const { min, max } = booth.LIMITS.distance;

  /** Nähe zählt mehr als Ferne, deshalb ist die Skala logarithmisch. 0 heißt ganz nah, 1 ganz weit. */
  const distanceToShare = (distance) => Math.log(distance / min) / Math.log(max / min);
  const shareToDistance = (share) => min * (max / min) ** Math.min(Math.max(share, 0), 1);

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

  function createCasePrint({ width, front, back, foam, filter, gain, play, keySize, rail }) {
    const middle = (front + back) / 2;
    const print = createPrint(width, front - back, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      const label = (text, { x, z }, gap = keySize / 2 + 0.38) => printText(pen, text, x, z - middle + gap, 0.32, { align: 'center' });
      label('Schaum', foam);
      label('Popschutz', filter);
      label('Gain', gain, 1.12);
      label('Start', play);
      // Lineal neben der Schiene, der gute Bereich ist hinterlegt.
      const toX = (distance) => rail.near + (rail.far - rail.near) * distanceToShare(distance);
      const z = rail.z - middle + 1.3;
      pen.save();
      pen.fillStyle = COLORS.ink;
      pen.fillRect(toX(22), z - 0.36, toX(14) - toX(22), 0.3);
      pen.restore();
      [3, 5, 10, 20, 40, 100].forEach((distance) => {
        pen.fillRect(toX(distance) - 0.02, z - 0.36, 0.04, 0.3);
        printText(pen, distance === 100 ? '1 m' : String(distance), toX(distance), z + 0.3, 0.3, { align: 'center' });
      });
      printText(pen, 'cm', toX(3) + 0.42, z + 0.3, 0.3);
    });
    print.position.set(0, 0.004, middle);
    return print;
  }

  const createBackPrint = ({ width, back }) => kit.createBackPrint(width, back, 'Aufnahme', 'Bitte Ruhe. Gebiss singt.');

  function createUnderside(layout) {
    const plate = kit.createNameplate(Math.min(6.4, layout.width - 2), 'Tonstudio 9', ['Zum Aufziehen. Zähne nicht im Lieferumfang.', 'Unter der Dusche nicht verwenden.']);
    plate.position.set(0, -1.504, (layout.front + layout.back) / 2);
    return plate;
  }

  /* ---------- Schiene ---------- */

  /** Schiene, auf der das Gebiss fährt. */
  function createRail({ rail }) {
    const from = rail.far - 1.7;
    const length = rail.near - from + 0.1;
    const group = new THREE.Group();
    const steel = createMaterial(COLORS.ink, { metalness: 0.3, roughness: 0.35 });
    [-0.48, 0.48].forEach((offset) => group.add(block(length, 0.09, 0.14, steel, { x: from + length / 2, y: 0.09, z: rail.z + offset }, 0.05)));
    return group;
  }

  /* ---------- Mikrofon und Raum ---------- */

  function createMicrophone({ mic }) {
    const group = new THREE.Group();
    const chrome = createMaterial('#d9d3c6', { metalness: 0.65, roughness: 0.28 });
    const dark = createMaterial(COLORS.base, { roughness: 0.7 });
    const { x, z } = mic;
    group.add(
      rod(0.72, 0.16, dark, { x: x + 0.3, y: 0.08, z }),
      rod(0.09, 0.8, chrome, { x: x + 0.3, y: 0.5, z }),
      createSolid(roundedBox(0.8, 1.5, 0.98, 0.32, 0.12), chrome, { x: x + 0.3, y: 2.05, z }),
      ...[0.95, 1.2, 1.45, 1.7].map((y) => block(0.88, 0.11, 1.05, dark, { x: x + 0.3, y, z }, 0.34)),
      block(0.9, 1.44, 0.16, chrome, { x: x + 0.3, y: 2.02, z }, 0.06),
    );
    return group;
  }

  /** Popschutz auf einem Bügel. Er klappt nach hinten weg, wenn er nicht gebraucht wird. */
  function createPopFilter({ mic }) {
    const x = mic.x - 0.42;
    const group = new THREE.Group();
    const ring = createSolid(new THREE.TorusGeometry(0.72, 0.075, 12, 40), createMaterial(COLORS.base), { x, y: 1.35, z: mic.z });
    ring.rotation.y = Math.PI / 2;
    const cloth = new THREE.Mesh(new THREE.CircleGeometry(0.7, 40), new THREE.MeshStandardMaterial({ color: COLORS.base, transparent: true, opacity: 0.5, side: THREE.DoubleSide, roughness: 1 }));
    cloth.position.set(x, 1.35, mic.z);
    cloth.rotation.y = Math.PI / 2;
    const arm = rod(0.06, 0.75, createMaterial(COLORS.base), { x, y: 0.35, z: mic.z });
    group.add(pivot({ x, y: 0.05, z: mic.z }, ring, cloth, arm));
    return { group, hinge: group.children[0] };
  }

  /** Kachelwand mit Schaumstoffplatten, die von oben einschweben. */
  function createWall({ wall }) {
    const group = new THREE.Group();
    const { x, z, width, height } = wall;
    const tiles = createPrint(width - 0.2, height - 0.2, (pen) => {
      pen.strokeStyle = '#b9a883';
      pen.lineWidth = 0.035;
      const size = 0.5;
      for (let line = -width / 2; line <= width / 2; line += size) strokeLine(pen, line, -height / 2, line, height / 2);
      for (let line = -height / 2; line <= height / 2; line += size) strokeLine(pen, -width / 2, line, width / 2, line);
    });
    kit.orientPrint(tiles, shapes.RIGHT, shapes.FRONT, shapes.DOWN);
    tiles.position.set(x, height / 2, z + 0.125);
    group.add(block(width, height, 0.24, createMaterial('#efe3cb', { roughness: 0.2, clearcoat: 0.9 }), { x, y: height, z }, 0.08), tiles);

    const foam = new THREE.Group();
    const surface = createMaterial(FOAM, { roughness: 1, clearcoat: 0 });
    const size = 0.5;
    const columns = Math.floor((width - 0.5) / size);
    const rows = Math.floor((height - 0.4) / size);
    foam.add(box(columns * size, rows * size, 0.12, surface, { x, y: height / 2, z: z + 0.2 }));
    const pyramids = new THREE.InstancedMesh(new THREE.ConeGeometry((size * Math.SQRT2) / 2, 0.36, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2), surface, columns * rows);
    pyramids.castShadow = pyramids.receiveShadow = true;
    const matrix = new THREE.Matrix4();
    for (let index = 0; index < columns * rows; index++) {
      const column = index % columns;
      const row = Math.floor(index / columns);
      matrix.makeTranslation(x + (column - (columns - 1) / 2) * size, height / 2 + (row - (rows - 1) / 2) * size, z + 0.44);
      pyramids.setMatrixAt(index, matrix);
    }
    foam.add(pyramids);
    group.add(foam);
    return { group, foam };
  }

  function strokeLine(pen, x1, y1, x2, y2) {
    pen.beginPath();
    pen.moveTo(x1, y1);
    pen.lineTo(x2, y2);
    pen.stroke();
  }

  /* ---------- Pegelschreiber ---------- */

  /** Schreibtisch mit Papier. Die Nadel sitzt rechts, das Papier läuft nach links. */
  function createWriter({ paper }) {
    const { x, z, width, depth, lean } = paper;
    const group = new THREE.Group();
    group.position.set(x, 0.42 + (Math.sin(lean) * depth) / 2, z);
    group.rotation.x = lean;

    const canvas = document.createElement('canvas');
    canvas.width = STRIP.pixels;
    canvas.height = Math.round((STRIP.pixels * depth) / width);
    const texture = canvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.85 }));
    sheet.receiveShadow = true;
    sheet.position.y = 0.01;

    const wood = createMaterial(COLORS.body);
    const chrome = createMaterial('#d9d3c6', { metalness: 0.65, roughness: 0.28 });
    const penX = width / 2 - 0.32;
    const roll = rod(0.24, depth + 0.1, createMaterial('#f6ecd6'), { x: -width / 2 - 0.02, y: -0.04, z: 0 });
    roll.rotation.x = Math.PI / 2;
    const rail = rod(0.07, depth + 0.5, chrome, { x: penX, y: 0.46, z: 0 });
    rail.rotation.x = Math.PI / 2;
    const lamp = createSolid(new THREE.SphereGeometry(0.2, 24, 12), new THREE.MeshStandardMaterial({ color: '#7d2a20', emissive: '#ff3a1c', emissiveIntensity: 0, roughness: 0.25 }), { x: penX, y: 0.78, z: -depth / 2 - 0.2 });
    const needle = new THREE.Group();
    const tip = createSolid(new THREE.ConeGeometry(0.1, 0.42, 16).rotateX(Math.PI), createMaterial('#d3311b'), { y: 0.22 });
    needle.add(block(0.42, 0.26, 0.36, createMaterial(COLORS.play), { y: 0.6 }), tip);
    needle.position.x = penX;
    group.add(
      block(width + 0.5, 0.7, depth + 0.7, wood, { y: 0 }, 0.2), sheet, roll, rail, needle, lamp,
      ...[-1, 1].map((side) => block(0.36, 0.6, 0.22, chrome, { x: penX, y: 0.58, z: side * (depth / 2 + 0.2) }, 0.08)),
    );

    /** @param {number[]} columns */
    function draw(columns) {
      levelStrip.drawStrip(canvas.getContext('2d'), canvas.width, canvas.height, columns);
      texture.needsUpdate = true;
    }

    return {
      group, needle, lamp, draw,
      /** Papier so weit schieben, dass die Stelle `share` (0 bis 1) unter der Nadel liegt. */
      scroll(share) { texture.offset.x = share === null ? 0 : share - (penX + width / 2) / width; },
      /** Ausschlag von -1 bis 1 auf dem Papier. */
      point(value) { needle.position.z = (value * depth * levelStrip.HEADROOM) / 2; },
    };
  }

  function createCable({ mic, paper, isPortrait }) {
    const rubber = createMaterial(COLORS.base, { roughness: 0.8 });
    const from = [mic.x + 0.75, 0.1, mic.z + 0.2];
    const to = isPortrait ? [mic.x + 1.1, 0.12, paper.z - paper.depth / 2 - 0.2] : [paper.x - paper.width / 2 - 0.2, 0.12, paper.z + 0.9];
    const bend = isPortrait ? [mic.x + 1.9, 0.1, (from[2] + to[2]) / 2] : [(from[0] + to[0]) / 2, 0.1, mic.z + 1.5];
    return wire([from, bend, to], 0.075, rubber, { isSmooth: true });
  }

  /* ---------- Tasten ---------- */

  function createSwitchKey(name, position, size, drawIcon) {
    const key = createKey({ size, color: KEY_COLORS[name], hasLamp: true, drawCap: drawIcon });
    key.root.position.set(position.x, 0, position.z);
    key.cap.userData = { action: 'toggle', name, gesture: 'press' };
    return Object.assign(key, { name, level: 0 });
  }

  const createSwitchKeys = ({ foam, filter, keySize }) => [
    createSwitchKey('foam', foam, keySize, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      [-0.36, 0, 0.36].forEach((x) => {
        pen.beginPath();
        pen.moveTo(x - 0.18, 0.24);
        pen.lineTo(x, -0.26);
        pen.lineTo(x + 0.18, 0.24);
        pen.fill();
      });
    }),
    createSwitchKey('filter', filter, keySize, (pen) => {
      pen.strokeStyle = COLORS.darkInk;
      pen.lineWidth = 0.09;
      pen.beginPath();
      pen.arc(0, -0.08, 0.34, 0, Math.PI * 2);
      pen.moveTo(0, 0.26);
      pen.lineTo(0, 0.52);
      pen.stroke();
    }),
  ];

  Studio.studioParts = {
    STRIP, distanceToShare, shareToDistance, createLayout, createCase, createCasePrint, createBackPrint, createUnderside, createRail,
    createMicrophone, createPopFilter, createWall, createWriter, createCable, createSwitchKeys,
  };
})();
