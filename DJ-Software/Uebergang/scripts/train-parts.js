/* Bauteile der Bahn: Gleisbett, Tunnel, Wagen, Elefant, das Schild „Jetzt“ und das Bedienfeld. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, createMaterial, createSolid, createPrint, printText, orientPrint, createNameplate, createBackPrint } = Studio.kit;
  const { RIGHT, FRONT, DOWN, block, box, ball, egg, rod, disc, wire, label, createEyes } = Studio.shapes;
  const { PART_NAMES, PART_SHADES, PART_BEATS, tracks } = Studio;

  const FLOOR = -1.7;
  const TRACKS = { a: -1.5, b: 0.95 }; // z
  const CAR = { bar: 1.2, height: 1.02, depth: 1.6, gap: 0.16, wheel: 0.2 };
  const RISE = 1.32; // so hoch fährt ein lauter Zug über die Straße
  const TUNNEL = { x: 7.9, width: 1.9, top: 1.75 };
  const NOW_LINE = 0.12; // Breite des roten Strichs über Straße und Dächer
  const EDGE = 8; // dahinter steckt ein Takt ganz im Tunnel
  const CONSOLE = { y: -0.5, z: 3.25 };
  const FADER = { x: 5.35, length: 1.7 };
  const DIAL = { x: 3.1, radius: 0.4 };
  const BARS = PART_BEATS / 4;
  const POOL = 15; // Takte, die je Zug höchstens zu sehen sind

  /* ---------- Bahnhof ---------- */

  function createGround() {
    const street = createMaterial('#4a2f40', { roughness: 0.75 });
    const hill = createMaterial('#5d7f3c', { roughness: 0.8 });
    const leaf = createMaterial('#7da552', { roughness: 0.7 });
    const dark = createMaterial(COLORS.well, { roughness: 1 });
    const bodies = [
      block(17.7, 0.2, 5.3, dark, { y: -1.5, z: -0.35 }, 0.05),
      block(17.7, 1.66, 0.62, street, { z: -2.69 }, 0.08),
      block(17.7, 1.66, 0.7, street, { z: -0.275 }, 0.06),
      block(17.7, 1.66, 0.5, street, { z: 2.08 }, 0.08),
      block(17.7, 1.2, 1.95, street, { y: CONSOLE.y, z: CONSOLE.z }, 0.3),
      ...[-1, 1].map((side) => block(TUNNEL.width, TUNNEL.top - FLOOR - 0.02, 5.3, hill, { x: side * TUNNEL.x, y: TUNNEL.top, z: -0.35 }, 0.35)),
    ];
    const portals = [-1, 1].flatMap((side) => Object.values(TRACKS).map((z) => (
      box(0.02, RISE + 0.12, CAR.depth + 0.14, dark, { x: side * (TUNNEL.x - TUNNEL.width / 2), y: (RISE + 0.12) / 2, z }))));
    const bushes = [[-8.2, -2, 0.55], [-7.6, -1.3, 0.38], [-8, 1.3, 0.45], [7.7, -2.1, 0.42], [8.3, -1.4, 0.58], [7.8, 1.2, 0.36]]
      .map(([x, z, radius]) => ball(radius, leaf, { x, y: TUNNEL.top + radius * 0.35, z }));
    const back = createBackPrint(17.7, -3, 'Umsteigen', 'Bitte nur bei voller Fahrt', COLORS.ink);
    const plate = createNameplate(8.4, 'Umsteigen', ['Zwei Züge, sieben Gäste', 'Höchstens ein Elefant pro Übergang']);
    plate.position.set(0, FLOOR - 0.004, 0);
    return { bodies, extras: [...portals, ...bushes, createConsolePrint(), back, plate] };
  }

  function createConsolePrint() {
    const print = createPrint(17, 1.9, (pen) => {
      pen.fillStyle = COLORS.ink;
      const text = (words, x) => printText(pen, words, x, 0.82, 0.27, { align: 'center' });
      [['A', -1], ['B', 1]].forEach(([name, side]) => {
        text(`Lautstärke ${name}`, side * FADER.x);
        text(`Bass ${name}`, side * DIAL.x);
      });
    });
    print.position.set(0, CONSOLE.y + 0.006, CONSOLE.z);
    return print;
  }

  /** Lässt einen Aufdruck von selbst leuchten, weil die Sonne von hinten kommt. */
  function lightUp(print, strength) {
    Object.assign(print.material, { emissiveMap: print.material.map, emissiveIntensity: strength });
    print.material.emissive.set('#ffffff');
    return print;
  }

  function createSign() {
    const red = createMaterial('#e5431f', { roughness: 0.4 });
    const group = new THREE.Group();
    const top = 3.5;
    group.add(
      rod(0.08, top, red, { y: top / 2, z: -2.72 }),
      block(2.1, 0.76, 0.14, red, { y: top + 0.7, z: -2.7 }, 0.06),
      lightUp(label(2, 0.72, 'Jetzt', '#fff6e3', { y: top + 0.32, z: -2.62 }), 0.6),
      ...[[-2.69, 0.62], [-0.275, 0.7], [2.08, 0.5]].map(([z, depth]) => box(NOW_LINE, 0.02, depth, red, { y: 0.01, z })),
    );
    return group;
  }

  /* ---------- Züge ---------- */

  /** Aufdruck fürs Dach: vorn die Nummer des Takts, dahinter der Name des Teils, über mehrere Takte verteilt. */
  function createRoofPrints() {
    return PART_NAMES.map((name) => Array.from({ length: BARS }, (_, bar) => createPrint(CAR.bar, CAR.depth, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      printText(pen, String(bar + 1), 0, CAR.depth / 2 - 0.12, 0.4, { align: 'center', weight: 850 });
      printText(pen, name, -CAR.bar / 2 + 0.3 - bar * CAR.bar, 0.16, 0.9, { weight: 850 });
    })));
  }

  function createWindow() {
    return lightUp(createPrint(CAR.bar, CAR.height, (pen) => {
      pen.fillStyle = '#ffe9b8';
      pen.beginPath();
      pen.roundRect(-0.4, -0.3, 0.8, 0.46, 0.1);
      pen.fill();
    }), 0.45);
  }

  /** Ein Zug aus einzelnen Takten. Acht davon sind ein Wagen, danach kommt eine Lücke. */
  function createTrain(name, roofPrints, window) {
    const group = new THREE.Group();
    group.position.z = TRACKS[name];
    const paints = PART_SHADES.map((shade) => createMaterial(new THREE.Color(tracks[name].color).multiplyScalar(shade), { roughness: 0.4 }));
    const steel = createMaterial('#d8c9b0', { roughness: 0.3, metalness: 0.7 });
    const tire = createMaterial('#2b1a26', { roughness: 0.7 });
    const body = new THREE.BoxGeometry(CAR.bar, CAR.height, CAR.depth);
    const last = new THREE.BoxGeometry(CAR.bar - CAR.gap, CAR.height, CAR.depth).translate(-CAR.gap / 2, 0, 0);
    const bars = Array.from({ length: POOL }, () => {
      const car = createSolid(body, paints[0], { y: -CAR.height / 2 });
      const roof = new THREE.Mesh(roofPrints[0][0].geometry, roofPrints[0][0].material);
      roof.position.y = 0.006;
      const pane = orientPrint(new THREE.Mesh(window.geometry, window.material), RIGHT, FRONT, DOWN);
      pane.position.set(0, -CAR.height / 2, CAR.depth / 2 + 0.006);
      const holder = new THREE.Group();
      holder.add(car, roof, pane, disc(CAR.wheel, CAR.depth - 0.1, tire, { y: -CAR.height - 0.08 }), disc(0.09, CAR.depth - 0.06, steel, { y: -CAR.height - 0.08 }));
      group.add(holder);
      return { holder, car, roof };
    });
    group.add(
      box(15.4, 0.08, CAR.depth, steel, { y: -CAR.height - 0.34 }),
      box(NOW_LINE, 0.03, CAR.depth, createMaterial('#e5431f', { emissive: '#e5431f', emissiveIntensity: 0.4 }), { y: 0.02 }),
    );

    /** @param {number} beat Schlag, der gerade am Schild „Jetzt“ liegt */
    function show(beat) {
      const now = beat / 4;
      const first = Math.ceil(now - 0.5 - EDGE / CAR.bar);
      bars.forEach(({ holder, car, roof }, index) => {
        const bar = first + index;
        const x = (bar + 0.5 - now) * CAR.bar;
        holder.visible = Math.abs(x) <= EDGE;
        holder.position.x = x;
        const inPart = ((bar % BARS) + BARS) % BARS;
        const part = (((bar - inPart) / BARS) % 4 + 4) % 4;
        car.material = paints[part];
        car.geometry = inPart === BARS - 1 ? last : body;
        roof.material = roofPrints[part][inPart].material;
      });
    }

    return { group, show };
  }

  /* ---------- Elefant ---------- */

  /** Der Bass als aufblasbarer Elefant. `air` 1 ist prall, 0 eine leere Hülle. */
  function createElephant(name) {
    const root = new THREE.Group();
    const skin = createMaterial('#9488ac', { roughness: 0.35, clearcoat: 0.8 });
    const ear = createMaterial('#776a92', { roughness: 0.4, clearcoat: 0.8 });
    const cloth = createMaterial(tracks[name].color, { roughness: 0.5 });
    const legs = [[-0.5, -0.32], [-0.5, 0.32], [0.42, -0.32], [0.42, 0.32]].map(([x, z]) => rod(0.2, 0.7, skin, { x, y: 0.35, z }));
    const blanket = egg([0.56, 0.68, 0.7], cloth, { x: -0.06, y: 1.1 });
    const head = new THREE.Group();
    head.position.set(0.98, 1.45, 0);
    head.rotation.y = -0.65; // schaut zu dir
    head.add(
      ball(0.52, skin, {}),
      wire([[0.4, -0.1, 0], [0.72, -0.35, 0], [0.8, -0.75, 0], [0.98, -0.98, 0]], 0.15, skin, { isSmooth: true }), ball(0.15, skin, { x: 0.98, y: -0.98 }),
      ...[-1, 1].map((side) => egg([0.34, 0.52, 0.1], ear, { x: -0.16, y: 0.02, z: side * 0.52 })),
      ...createEyes(0.11, [[0.4, 0.18, -0.24], [0.4, 0.18, 0.24]], [1, 0, 0]),
    );
    root.add(...legs, egg([0.92, 0.66, 0.66], skin, { y: 1.08 }), blanket, head, wire([[-0.88, 1.15, 0], [-1.05, 0.95, 0], [-1.08, 0.7, 0]], 0.05, skin, { isSmooth: true }));

    /**
     * @param {number} air Bass, 0 bis 1
     * @param {number} size Größe, wächst mit der Lautstärke
     * @param {number} hop 0 bis 1, drückt ihn auf jedem Schlag zusammen
     */
    function show(air, size, hop) {
      root.visible = size > 0.06;
      const squash = 1 - (1 - hop) * 0.09 * air;
      root.scale.set(size * (0.86 + 0.14 * air) * (2 - squash), size * (0.07 + 0.93 * air) * squash, size);
    }

    return { root, show };
  }

  /* ---------- Bedienfeld ---------- */

  /** Name, Aufdruck, x, Farbe */
  const KEYS = [
    ['a', 'A', -7.5, tracks.a.color], ['call', 'Jetzt!', -1.3, '#ee6a34'], ['swap', 'Tausch', 0, '#9d8fb8'],
    ['ears', 'Hören', 1.3, '#a9d6bf'], ['b', 'B', 7.5, tracks.b.color],
  ];

  const createKeys = () => Studio.createKeyRow(KEYS, { size: 1.05, y: CONSOLE.y, z: CONSOLE.z });

  /** Lautstärke und Bass je Song, gespiegelt wie auf einem echten Mischpult. */
  function createRegulators() {
    const { createFader, createDial } = Studio.deskParts;
    return new Map([['a', -1], ['b', 1]].flatMap(([name, side]) => {
      const { color } = tracks[name];
      const fader = createFader({ x: side * FADER.x, z: CONSOLE.z, length: FADER.length, color, isAcross: true });
      const dial = createDial({ x: side * DIAL.x, z: CONSOLE.z - 0.05, radius: DIAL.radius, color });
      [fader, dial].forEach(({ group }) => { group.position.y = CONSOLE.y; });
      return [[`${name}.fader`, fader], [`${name}.low`, dial]];
    }));
  }

  Studio.trainParts = {
    TRACKS, CAR, RISE, FADER,
    createGround, createSign, createRoofPrints, createWindow, createTrain, createElephant, createKeys, createRegulators,
  };
})();
