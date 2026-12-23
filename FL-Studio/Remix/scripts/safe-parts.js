/*
 * Bauteile des Tresors. Vorn ist +z, Winkel laufen wie bei einer Uhr: 0 ist oben, C steht auf der Zwölf.
 * Ein Halbton sind am Rad 30 Grad und an der Tempo-Scheibe 22. Die Rollen des Riemens haben genau dieses Verhältnis.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, createMaterial, createSolid, createPrint, printText, orientPrint, createNameplate, createPlayKey } = Studio.kit;
  const { RIGHT, UP, DOWN, FRONT, block, ball, rod, disc, plate, label } = Studio.shapes;
  const { NOTES, sungNotes, semitonesOf } = Studio.remixRules;

  const PALETTE = { body: '#ee6a34', ring: COLORS.ink, dark: '#2b1a26', brass: '#e9ab22', open: '#a9d6bf', door: '#49303f', lining: '#6b2f3a' };
  const DEPTH = 4.2;
  const FLOOR = -1.7;
  const BASE = -1.32; // Unterkante des Gehäuses, darunter stehen die Füße
  const RING = { inner: 1.86, notch: 2.36, label: 2.66, outer: 2.98, depth: 0.34 };
  const BOLT = { width: 0.36, length: 1.35, blocked: 1.82, home: 2.3 };
  const DEGREES = { wheel: 30, tempo: 22 }; // je Halbton
  const PULLEY = { wheel: 0.41, tempo: 0.56, z: 1.12 };
  const TEMPO_MARKS = [70, 80, 90, 100, 110, 124, 150];
  const ROOT_NOTE = 9;

  /** Punkt auf dem Zifferblatt. @param {number} degrees im Uhrzeigersinn ab oben */
  function onDial(degrees, radius) {
    const angle = THREE.MathUtils.degToRad(degrees);
    return { x: Math.sin(angle) * radius, y: Math.cos(angle) * radius };
  }

  /** Alle Maße. Im Hochformat liegt das Fach unter dem Schloss, und seine Klappe fällt wie eine Zugbrücke. */
  function createLayout(isPortrait) {
    return isPortrait
      ? {
        isPortrait, width: 9.4, height: 11.9, lock: { x: 0.72, y: 7.3 }, tempo: { x: -3.05, y: 5.2 },
        play: { x: -3.6, y: 9.6 }, screen: { x: -3.6, y: 8.05 }, room: { x: 0, y: 1.25, width: 8.5, height: 4.2 }, singer: 1.12,
      }
      : {
        isPortrait, width: 13.3, height: 7, lock: { x: -1.2, y: 2.2 }, tempo: { x: -4.97, y: 0.1 },
        play: { x: -5.5, y: 4.55 }, screen: { x: -5.5, y: 2.95 }, room: { x: 4.2, y: 2.2, width: 4.1, height: 6 }, singer: 1.16,
      };
  }

  /* ---------- Gehäuse ---------- */

  function traceRoundedRect(path, x, y, width, height, radius) {
    const [left, right, bottom, top] = [x - width / 2, x + width / 2, y - height / 2, y + height / 2];
    path.moveTo(left + radius, bottom);
    path.lineTo(right - radius, bottom).quadraticCurveTo(right, bottom, right, bottom + radius);
    path.lineTo(right, top - radius).quadraticCurveTo(right, top, right - radius, top);
    path.lineTo(left + radius, top).quadraticCurveTo(left, top, left, top - radius);
    path.lineTo(left, bottom + radius).quadraticCurveTo(left, bottom, left + radius, bottom);
    return path;
  }

  function createBody({ width, height, room }) {
    const paint = createMaterial(PALETTE.body);
    const centerY = BASE + height / 2;
    const front = traceRoundedRect(new THREE.Shape(), 0, centerY, width, height, 0.55);
    front.holes.push(traceRoundedRect(new THREE.Path(), room.x, room.y, room.width, room.height, 0.25));
    const back = traceRoundedRect(new THREE.Shape(), 0, centerY, width, height, 0.55);
    const dark = createMaterial(PALETTE.dark);
    const feet = [-1, 1].flatMap((side) => [-1, 1].map((end) => rod(0.42, BASE - FLOOR, dark, {
      x: side * (width / 2 - 1), y: (BASE + FLOOR) / 2, z: end * (DEPTH / 2 - 0.8),
    })));
    return [plate(front, DEPTH - 0.3, paint, { z: DEPTH / 2 }), plate(back, 0.3, paint, { z: -DEPTH / 2 + 0.3 }), ...feet];
  }

  /** Rückseite und Unterseite, für alle, die das Gerät umdrehen. */
  function createInscriptions({ width, height }) {
    const back = createPrint(width - 1.4, 2.6, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      printText(pen, 'REMIX', 0, 0.1, 1.7, { align: 'center', weight: 900 });
      printText(pen, 'Knacken ja, ausräumen nein', 0, 0.95, 0.5, { align: 'center', maxWidth: width - 1.6 });
    });
    orientPrint(back, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), DOWN);
    back.position.set(0, BASE + height / 2, -DEPTH / 2 - 0.006);
    const under = createNameplate(5.4, 'Tresor 14', ['12 Töne, 6 Bolzen, 1 Riemen', 'Passt nur, wenn es passt']);
    under.position.set(0, BASE - 0.006, 0);
    return [back, under];
  }

  /* ---------- Schloss ---------- */

  /** Ring mit zwölf Kerben nach innen. */
  function createRingShape() {
    const shape = new THREE.Shape().absarc(0, 0, RING.outer, 0, Math.PI * 2);
    const half = BOLT.width / 2 + 0.06;
    const lean = THREE.MathUtils.radToDeg(Math.asin(half / RING.inner));
    const outline = NOTES.flatMap((_, note) => {
      const angle = note * DEGREES.wheel;
      const depth = Math.hypot(RING.notch, half);
      const flare = THREE.MathUtils.radToDeg(Math.atan2(half, RING.notch));
      const arc = [0, 0.25, 0.5, 0.75].map((part) => onDial(angle + lean + part * (DEGREES.wheel - 2 * lean), RING.inner));
      return [onDial(angle - lean, RING.inner), onDial(angle - flare, depth), onDial(angle + flare, depth), ...arc];
    });
    shape.holes.push(new THREE.Path(outline.map(({ x, y }) => new THREE.Vector2(x, y))));
    return shape;
  }

  /** Teil, das vom Mittelpunkt nach außen zeigt. */
  function radial(degrees) {
    const arm = new THREE.Group();
    arm.rotation.z = -THREE.MathUtils.degToRad(degrees);
    return arm;
  }

  function createGates() {
    const root = new THREE.Group();
    // Hinter offenen Kerben leuchtet es hell, ein Riegel verdeckt es.
    const glow = createMaterial(PALETTE.open, { emissive: PALETTE.open, emissiveIntensity: 0.35 });
    const ground = disc(RING.outer - 0.1, 0.1, glow, { z: 0.05 });
    root.add(ground, disc(RING.inner - 0.06, 0.12, createMaterial(PALETTE.dark), { z: 0.08 }));
    const ring = plate(createRingShape(), RING.depth, createMaterial(PALETTE.ring), { z: 0.1 + RING.depth });
    root.add(ring);
    const plugs = NOTES.map((name, note) => {
      const arm = radial(note * DEGREES.wheel);
      const plug = createSolid(new THREE.BoxGeometry(BOLT.width + 0.1, RING.notch - RING.inner, 0.3), createMaterial(PALETTE.dark), { y: (RING.notch + RING.inner) / 2 });
      arm.add(plug);
      const { x, y } = onDial(note * DEGREES.wheel, RING.label);
      root.add(arm, label(0.72, 0.52, name, COLORS.darkInk, { x, y, z: 0.1 + RING.depth + 0.006 }));
      return plug;
    });
    return { root, plugs, targets: [ring, ground, ...plugs] };
  }

  /** Rad mit einem Bolzen je gesungenem Ton. Der helle gehört dem Grundton. */
  function createWheel() {
    const root = new THREE.Group();
    const brass = createMaterial(PALETTE.brass, { metalness: 0.45, roughness: 0.3 });
    const bolts = sungNotes.map((note) => {
      const isRoot = note === ROOT_NOTE;
      const arm = radial(note * DEGREES.wheel);
      const color = isRoot ? '#fff6e3' : PALETTE.brass;
      const material = createMaterial(color, { emissive: '#ff2a1a', emissiveIntensity: 0, metalness: isRoot ? 0 : 0.35, roughness: 0.3 });
      const bolt = block(BOLT.width, BOLT.length, 0.26, material, { z: 0.3 }, 0.08);
      arm.add(bolt);
      root.add(arm);
      return { note, bolt, material, color: new THREE.Color(color) };
    });
    const rim = createSolid(new THREE.TorusGeometry(1.08, 0.12, 14, 60), brass, { z: 0.82 });
    const spokes = [45, 165, 285].flatMap((degrees) => {
      const arm = radial(degrees);
      const spoke = rod(0.09, 1.45, brass, { y: 0.72, z: 0.82 });
      const knob = ball(0.2, createMaterial(PALETTE.dark), { y: 1.5, z: 0.82 });
      arm.add(spoke, knob);
      root.add(arm);
      return [spoke, knob];
    });
    const hub = disc(0.34, 0.86, brass, { z: 0.56 });
    root.add(rim, hub);
    return { root, bolts, targets: [rim, hub, ...spokes, ...bolts.map(({ bolt }) => bolt)] };
  }

  /** Rolle für den Riemen, mit Rändern, damit er nicht abrutscht. */
  function createPulley(radius) {
    const steel = createMaterial('#8d7384', { metalness: 0.4, roughness: 0.35 });
    const group = new THREE.Group();
    group.add(disc(radius - 0.05, 0.26, steel, {}), disc(radius + 0.06, 0.06, steel, { z: -0.16 }), disc(radius + 0.06, 0.06, steel, { z: 0.16 }));
    group.position.z = PULLEY.z;
    const mark = block(0.1, radius * 0.7, 0.04, createMaterial(COLORS.ink), { y: radius * 0.92, z: 0.2 }, 0.02);
    group.add(mark);
    return group;
  }

  const tempoDegrees = (tempo) => semitonesOf(tempo) * DEGREES.tempo;

  function createTempoDial() {
    const root = new THREE.Group();
    const base = createSolid(new THREE.CylinderGeometry(1.3, 1.3, 0.14, 72), createMaterial(PALETTE.dark), { z: 0.07 });
    base.rotation.x = Math.PI / 2;
    const scale = createPrint(2.6, 2.6, (pen) => {
      pen.fillStyle = COLORS.ink;
      TEMPO_MARKS.forEach((tempo) => {
        const { x, y } = onDial(tempoDegrees(tempo), 1.06);
        printText(pen, String(tempo), x, -y + 0.09, 0.27, { align: 'center', weight: 750 });
      });
    });
    orientPrint(scale, RIGHT, FRONT, DOWN);
    scale.position.z = 0.146;
    const knob = new THREE.Group();
    const grip = disc(0.5, 0.86, createMaterial(PALETTE.brass, { metalness: 0.45, roughness: 0.3 }), { z: 0.56 });
    const pointer = block(0.12, 0.3, 0.1, createMaterial(PALETTE.brass), { y: 0.78, z: 0.2 }, 0.03);
    const pulley = createPulley(PULLEY.tempo);
    knob.add(grip, pointer, pulley);
    root.add(base, scale, knob);
    return { root, knob, targets: [grip, base, ...pulley.children] };
  }

  /* ---------- Riemen ---------- */

  const BELT_BEADS = 9;

  /** Umriss um zwei Kreise, wie ihn ein gespannter Riemen nimmt. */
  function beltPoints(a, radiusA, b, radiusB) {
    const distance = Math.hypot(b.x - a.x, b.y - a.y);
    const heading = Math.atan2(b.y - a.y, b.x - a.x);
    const lean = Math.acos(Math.min(1, (radiusA - radiusB) / distance));
    const arc = (center, radius, from, to, count) => Array.from({ length: count }, (_, index) => {
      const angle = from + ((to - from) * index) / (count - 1);
      return new THREE.Vector3(center.x + Math.cos(angle) * radius, center.y + Math.sin(angle) * radius, 0);
    });
    return [...arc(a, radiusA, heading + lean, heading + 2 * Math.PI - lean, 26), ...arc(b, radiusB, heading - lean, heading + lean, 18)];
  }

  /**
   * Riemen zwischen Tempo-Scheibe und Rad.
   * `setGrip(1)` spannt ihn über beide, bei 0 hängt er nur an der Tempo-Scheibe.
   */
  function createBelt({ tempo, lock }) {
    const root = new THREE.Group();
    root.position.z = PULLEY.z;
    const rubber = createMaterial('#170c13', { roughness: 0.75, clearcoat: 0 });
    const mesh = createSolid(new THREE.BufferGeometry(), rubber);
    const beadMaterial = createMaterial(COLORS.ink);
    const beads = Array.from({ length: BELT_BEADS }, () => ball(0.1, beadMaterial, {}));
    root.add(mesh, ...beads);
    const wheelAt = new THREE.Vector2(lock.x, lock.y);
    const tempoAt = new THREE.Vector2(tempo.x, tempo.y);
    const loose = tempoAt.clone().add(wheelAt.clone().sub(tempoAt).setLength(0.62));
    let path = null;
    let grip = null;

    return {
      root, targets: [mesh, ...beads],
      setGrip(value) {
        if (value === grip) return;
        grip = value;
        const end = loose.clone().lerp(wheelAt, value);
        path = new THREE.CurvePath();
        const points = beltPoints(tempoAt, PULLEY.tempo, end, 0.3 + (PULLEY.wheel - 0.3) * value);
        points.forEach((point, index) => path.add(new THREE.LineCurve3(point, points[(index + 1) % points.length])));
        mesh.geometry.dispose();
        mesh.geometry = new THREE.TubeGeometry(path, 150, 0.075, 8, true);
      },
      /** @param {number} degrees Drehung der Tempo-Scheibe, mit ihr laufen die hellen Punkte */
      roll(degrees) {
        const travel = (THREE.MathUtils.degToRad(degrees) * PULLEY.tempo) / path.getLength();
        beads.forEach((bead, index) => bead.position.copy(path.getPointAt((((index / BELT_BEADS - travel) % 1) + 1) % 1)));
      },
    };
  }

  /* ---------- Anzeige, Startknopf ---------- */

  /** Aufdruck, der sich neu beschriften lässt. */
  function createBoard(width, height, position, draw) {
    let pen = null;
    const mesh = createPrint(width, height, (context) => { pen = context; });
    orientPrint(mesh, RIGHT, FRONT, DOWN);
    mesh.position.set(position.x, position.y, position.z);
    let shown = '';
    return {
      mesh,
      write(...texts) {
        if (texts.join() === shown) return;
        shown = texts.join();
        pen.clearRect(-width / 2, -height / 2, width, height);
        draw(pen, ...texts);
        mesh.material.map.needsUpdate = true;
      },
    };
  }

  function createScreen({ x, y }) {
    const frame = block(2, 1.02, 0.2, createMaterial(PALETTE.dark), { x, y: y + 0.51, z: DEPTH / 2 + 0.06 }, 0.16);
    const board = createBoard(1.8, 0.86, { x, y, z: DEPTH / 2 + 0.166 }, (pen, tempo) => {
      pen.fillStyle = '#ffc24b';
      printText(pen, tempo, -0.8, 0.24, 0.66, { weight: 800, maxWidth: 0.96 });
      printText(pen, 'BPM', 0.82, 0.24, 0.26, { align: 'right', weight: 650 });
    });
    return { frame, board };
  }

  function createStartKey({ x, y }) {
    const key = createPlayKey(1.5);
    key.root.rotation.x = Math.PI / 2;
    key.root.position.set(x, y, DEPTH / 2 + 0.02);
    return key;
  }

  /* ---------- Fach mit Tür ---------- */

  /** Innenraum mit Sänger, Boxen und Discokugel. */
  function createRoom({ room, singer: size, isPortrait }) {
    const root = new THREE.Group();
    root.position.set(room.x, room.y - room.height / 2, 0);
    const lining = createSolid(new THREE.BoxGeometry(room.width - 0.02, room.height - 0.02, DEPTH - 0.7),
      createMaterial(PALETTE.lining, { side: THREE.BackSide, emissive: PALETTE.lining, emissiveIntensity: 0.4 }), { y: room.height / 2, z: -0.1 });
    lining.castShadow = false;
    const light = new THREE.PointLight('#ffcf8a', 0, 14, 1.6);
    light.position.set(0, room.height * 0.72, DEPTH / 2 - 0.5);

    const podium = disc(1.25, 0.3, createMaterial(PALETTE.brass, { metalness: 0.3 }), { y: 0.15, z: 0.35 });
    podium.rotation.x = 0; // Scheiben zeigen sonst nach vorn
    const dentures = Studio.createDentures();
    const singer = new THREE.Group();
    singer.add(dentures.group);
    singer.rotation.y = -Math.PI / 2;
    singer.position.set(0, 0.3, 0.15);
    singer.scale.setScalar(size);

    const globeX = isPortrait ? 2.5 : 0; // im niedrigen Fach neben den Augen
    const mirrors = createMaterial('#fff3dc', { metalness: 0.9, roughness: 0.18, flatShading: true });
    const globe = createSolid(new THREE.IcosahedronGeometry(0.52, 2), mirrors, { x: globeX, y: room.height - 1.15, z: 0.4 });
    const cord = rod(0.03, 0.7, createMaterial(PALETTE.dark), { x: globeX, y: room.height - 0.35, z: 0.4 });
    const wood = createMaterial(PALETTE.dark);
    const cone = createMaterial(PALETTE.brass);
    const speakers = [-1, 1].map((side) => {
      const speaker = new THREE.Group();
      speaker.add(block(0.86, 2.1, 0.8, wood, { y: 2.1 }), disc(0.3, 0.08, cone, { y: 0.62, z: 0.42 }), disc(0.18, 0.08, cone, { y: 1.45, z: 0.42 }));
      speaker.position.set(side * (room.width / 2 - 0.5), 0, -0.75);
      return speaker;
    });
    root.add(lining, light, podium, singer, globe, cord, ...speakers);
    return { root, light, singer, globe, speakers, setMouth: dentures.setMouth };
  }

  /** Tür mit Tonart-Schild. Der Drehpunkt liegt an der Kante, `swing` öffnet sie von 0 bis 1. */
  function createDoor({ room, isPortrait }) {
    const root = new THREE.Group();
    const [width, height] = [room.width - 0.08, room.height - 0.08];
    const center = isPortrait ? { x: 0, y: height / 2 } : { x: -width / 2, y: 0 };
    root.position.set(isPortrait ? room.x : room.x + width / 2, isPortrait ? room.y - height / 2 : room.y, DEPTH / 2);
    const steel = createMaterial(PALETTE.door);
    const panel = plate(traceRoundedRect(new THREE.Shape(), center.x, center.y, width, height, 0.25), 0.4, steel, { z: 0.12 });
    const handleAt = isPortrait ? { x: center.x, y: height - 0.6 } : { x: -width + 0.5, y: 0 };
    const handle = block(isPortrait ? 1.7 : 0.26, isPortrait ? 0.26 : 1.7, 0.3, createMaterial(PALETTE.brass, { metalness: 0.45, roughness: 0.3 }),
      { x: handleAt.x, y: handleAt.y + (isPortrait ? 0.13 : 0.85), z: 0.36 }, 0.12);
    const printAt = isPortrait ? { x: 0, y: height / 2 - 0.35 } : { x: center.x + 0.35, y: 0 };
    const printWidth = isPortrait ? 6.4 : 2.9;
    const sign = createBoard(printWidth, 2.6, { ...printAt, z: 0.127 }, (pen, key, symbols) => {
      pen.fillStyle = COLORS.ink;
      printText(pen, 'Akkorde in', 0, -0.72, 0.42, { align: 'center' });
      printText(pen, key, 0, 0.32, 1.1, { align: 'center', weight: 900, maxWidth: printWidth });
      pen.fillStyle = PALETTE.brass;
      printText(pen, symbols, 0, 0.98, 0.44, { align: 'center', maxWidth: printWidth });
    });
    const motto = createPrint(width - 0.7, 2.4, (pen) => {
      pen.fillStyle = COLORS.ink;
      printText(pen, 'NUR FÜR', 0, -0.2, 0.86, { align: 'center', weight: 900, maxWidth: width - 0.8 });
      printText(pen, 'ZUHAUSE', 0, 0.75, 0.86, { align: 'center', weight: 900, maxWidth: width - 0.8 });
    });
    // Auf der Innenseite: seitlich lesbar bei der Drehtür, vom Boden lesbar bei der Klappe.
    orientPrint(motto, isPortrait ? RIGHT : new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), isPortrait ? UP : DOWN);
    motto.position.set(center.x, center.y, -0.286);
    root.add(panel, handle, sign.mesh, motto);

    /** @param {number} shake kleiner Ausschlag, wenn jemand vergeblich rüttelt */
    function swing(opening, shake) {
      if (isPortrait) root.rotation.x = opening * 1.76 + shake; else root.rotation.y = opening * 1.8 + shake;
    }

    return { root, sign, swing, targets: [panel, handle] };
  }

  Studio.safeParts = {
    DEPTH, RING, BOLT, DEGREES, PULLEY, createLayout, createBody, createInscriptions, createGates, createWheel, createPulley, createTempoDial, tempoDegrees,
    createBelt, createScreen, createStartKey, createRoom, createDoor,
  };
})();
