/* Bauteile des Spielbretts in 3D: Brett mit Feldern, Fahnen, Startplatz, Zaun, Bedienfeld. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, createMaterial, createPrint, printText, createNameplate, createBackPrint } = Studio.kit;
  const { block, box, rod, plate, polygon } = Studio.shapes;
  const { PART_NAMES, PART_SHADES, PART_BEATS, FLAG_COLORS, tracks } = Studio;

  const FLOOR = -1.7;
  const FIELD = 0.46;
  const LEFT = -6.15;
  const ROW = { first: -2.62, pitch: 1.36, depth: 1.22 };
  const GAMMA = 2.2; // three.js rechnet linear, mit dieser Potenz sind die Zeilen so hell wie in der flachen Ansicht
  const TOP = 0.1; // Oberseite der Felder
  const CONSOLE = { y: -0.45, z: 3.35, depth: 1.75 };
  const BARS = PART_BEATS / 4;

  /** Platz auf dem Brett für eine Spalte in Schlägen und eine Zeile, auch dazwischen. */
  const positionOf = ({ col, row }) => ({ x: LEFT + col * FIELD, z: ROW.first + row * ROW.pitch });

  /* ---------- Brett ---------- */

  function createBoard() {
    const wood = createMaterial(COLORS.body, { roughness: 0.6 });
    const bodies = [
      block(17.7, 1.66, 5.8, wood, { z: -0.58 }, 0.3),
      block(17.7, 1.2, CONSOLE.depth, wood, { y: CONSOLE.y, z: CONSOLE.z }, 0.3),
    ];
    const rows = PART_NAMES.flatMap((name, row) => {
      const paint = createMaterial(new THREE.Color(tracks.a.color).multiplyScalar(PART_SHADES[row] ** GAMMA), { roughness: 0.5 });
      const { z } = positionOf({ col: 0, row });
      const tiles = Array.from({ length: BARS }, (_, bar) => (
        block(FIELD * 4 - 0.06, 0.2, ROW.depth, paint, { x: LEFT + (bar * 4 + 2) * FIELD, y: TOP, z }, 0.1)));
      return [...tiles, createRowPrint(z), createRowName(name, z)];
    });
    const back = createBackPrint(17.7, -3.48, 'Zurück auf Los', 'Vier Zeilen, 128 Felder', COLORS.ink);
    const base = createNameplate(8.4, 'Zurück auf Los', ['Ein Spiel für eine Figur und einen Geist', 'Schummeln mit Fahnen ist erlaubt']);
    base.position.set(0, FLOOR - 0.004, 0);
    return { bodies, extras: [...rows, back, base] };
  }

  /** Nummern der Takte und Striche zwischen den Schlägen. */
  function createRowPrint(z) {
    const width = PART_BEATS * FIELD;
    const print = createPrint(width, ROW.depth, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      for (let beat = 0; beat < PART_BEATS; beat++) {
        const x = -width / 2 + beat * FIELD;
        if (beat % 4 === 0) printText(pen, String(beat / 4 + 1), x + 0.1, -ROW.depth / 2 + 0.34, 0.3, { weight: 850 });
        else pen.fillRect(x - 0.012, -0.2, 0.024, ROW.depth / 2 + 0.08);
      }
    });
    print.position.set(LEFT + width / 2, TOP + 0.004, z);
    return print;
  }

  function createRowName(name, z) {
    const print = createPrint(2.4, ROW.depth, (pen) => {
      pen.fillStyle = COLORS.ink;
      printText(pen, name, -1.12, 0.14, 0.44, { weight: 800, maxWidth: 1.9 });
    });
    print.position.set(LEFT - 1.33, 0.008, z);
    return print;
  }

  /* ---------- Was auf dem Brett steht ---------- */

  function createFlag(number) {
    const root = new THREE.Group();
    const cloth = createMaterial(FLAG_COLORS[number - 1], { roughness: 0.5, side: THREE.DoubleSide, emissive: FLAG_COLORS[number - 1], emissiveIntensity: 0.25 });
    root.add(
      rod(0.035, 1.5, createMaterial('#fff6e3', { roughness: 0.4 }), { y: 0.75 }),
      rod(0.13, 0.06, createMaterial('#fff6e3', { roughness: 0.4 }), { y: 0.03 }),
      plate(polygon([0, 0], [0.78, -0.27], [0, -0.56]), 0.05, cloth, { x: 0.02, y: 1.5, z: 0.025 }),
    );
    return root;
  }

  function createStart() {
    const sign = block(0.66, 0.06, 0.3, createMaterial('#e5431f', { roughness: 0.4 }), {}, 0.05);
    const print = createPrint(0.66, 0.3, (pen) => {
      pen.fillStyle = '#fff6e3';
      printText(pen, 'LOS', 0, 0.09, 0.26, { align: 'center', weight: 850 });
    });
    print.position.y = 0.004;
    sign.add(print);
    return sign;
  }

  /** Ein Stück Zaun um einen Loop: leuchtender Boden, zwei Latten und zwei Tore. */
  function createFence() {
    const root = new THREE.Group();
    const paint = createMaterial('#a9d6bf', { roughness: 0.35, emissive: '#7fe0b4', emissiveIntensity: 0.55 });
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, ROW.depth).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#d5f5e3', transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
    );
    glow.position.y = TOP + 0.008;
    const edge = ROW.depth / 2 + 0.02;
    const rails = [-edge, edge].flatMap((z) => [0.2, 0.42].map((y) => box(1, 0.07, 0.06, paint, { y: TOP + y, z })));
    const posts = [-0.5, 0.5].flatMap((side) => [-edge, edge].map((z) => ({ side, post: rod(0.07, 0.62, paint, { y: TOP + 0.31, z }) })));
    root.add(glow, ...rails, ...posts.map(({ post }) => post));

    /** @param {{ row, from, to } | undefined} piece Spalten in Schlägen */
    function show(piece) {
      root.visible = Boolean(piece);
      if (!piece) return;
      const width = (piece.to - piece.from) * FIELD;
      const { x, z } = positionOf({ col: (piece.from + piece.to) / 2, row: piece.row });
      root.position.set(x, 0, z);
      [glow, ...rails].forEach((part) => { part.scale.x = width; });
      posts.forEach(({ side, post }) => { post.position.x = side * width; });
    }

    return { root, show };
  }

  /* ---------- Bedienfeld ---------- */

  /** Name, Aufdruck, x, Farbe */
  const KEYS = [
    ['a', 'A', -8.05, tracks.a.color], ['cue', 'CUE', -6.95, '#ee6a34'],
    ...FLAG_COLORS.map((color, index) => [`flag${index + 1}`, String(index + 1), -5.4 + index * 1.1, new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.25)]),
    ['magnet', 'Q', -0.55, '#f0e2c4'], ['slip', 'Slip', 0.55, '#f0e2c4'],
    ['half', '½', 2.1, '#a9d6bf'], ['loop', 'Loop', 3.2, '#a9d6bf'], ['double', '×2', 4.3, '#a9d6bf'],
    ['b', 'B', 8.05, tracks.b.color],
  ];

  const createKeys = () => Studio.createKeyRow(KEYS, { size: 0.98, y: CONSOLE.y, z: CONSOLE.z });

  /** Anzeige neben der Loop-Taste: wie viele Schläge der Loop lang ist. */
  function createSizeDisplay() {
    const width = 2;
    let pen;
    let shown = null;
    const print = createPrint(width, 1.1, (context) => { pen = context; });
    print.position.set(6, CONSOLE.y + 0.006, CONSOLE.z);

    function show(beats) {
      if (beats === shown) return;
      shown = beats;
      pen.clearRect(-width / 2, -0.55, width, 1.1);
      pen.fillStyle = '#a9d6bf';
      printText(pen, String(beats), 0, 0.16, 0.78, { align: 'center', weight: 850 });
      printText(pen, beats === 1 ? 'Schlag' : 'Schläge', 0, 0.48, 0.26, { align: 'center' });
      print.material.map.needsUpdate = true;
    }

    return { print, show };
  }

  Studio.boardParts = { TOP, ROW, positionOf, createBoard, createFlag, createStart, createFence, createKeys, createSizeDisplay };
})();
