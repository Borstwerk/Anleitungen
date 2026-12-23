/* Bauteile des Klangwalzwerks: Gehäuse, Kurvenscheiben, Walze, Backen, Schieber, LFO-Rad und das Band. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit } = Studio;
  const { COLORS, roundedBox, createPrint, printText, createNameplate, createStrip, createMaterial: material, createSolid: solid } = kit;
  const { STEP, COUNTS } = Studio.ribbonScale;
  const { CURVES } = Studio.patchRules;

  const BODY_COLOR = '#7fb2cf';
  const BAND_COLOR = '#f2b21c';
  const BRASS = '#e0a83a';
  const CAM_COLORS = ['#f0e2c4', '#ef8f95', '#a9d6bf'];
  const LANE = { z: -2.3, width: 2.6, y: 1.35, thickness: 0.13 };
  const CAM_RADIUS = 0.74;
  const ROLLER = { radius: 0.36, low: 0.42, high: 1.42 };
  const JAW = { height: 0.8, closed: 0.1, travel: 0.62 };
  const FADER = { travel: 1.35, capDepth: 0.36 };
  const DRAPE = { radius: 0.62, drop: 0.7 };
  const PIN_REACH = 0.4;
  const TAU = Math.PI * 2;

  /* ---------- Aufteilung ---------- */

  const spread = (names, x, gap, z) => Object.fromEntries(names.map((name, index) => [name, { x: x + index * gap, z }]));
  const ENVELOPE = ['attack', 'decay', 'sustain', 'release'];

  /** Breit: alle Regler in einer Reihe unter ihrem Teil der Maschine. Hochformat: zwei Reihen. */
  function createLayout(isPortrait) {
    const back = -4.3;
    return isPortrait
      ? {
        isPortrait, back, width: 10.8, front: 6.7,
        lane: { start: -4.15, roller: -1.45, jaws: 0.05, end: 4.75 },
        cams: [-4.3, -2.55, -0.8].map((x) => ({ x, z: 0.95 })),
        knobs: { cutoff: { x: 1.65, z: 0.95 }, resonance: { x: 3.75, z: 0.95 }, lfoDepth: { x: 1.15, z: 4.4 } },
        faders: spread(ENVELOPE, -4.4, 0.74, 4.4),
        lfo: { x: -0.75, z: 4.4 }, play: { x: 3.75, z: 4.4 },
        titles: [['Oszillatoren', -2.55, 2.75], ['Filter', 2.7, 2.75], ['Hüllkurve', -3.3, 6.2], ['LFO', 0.2, 6.2]],
      }
      : {
        isPortrait, back, width: 17.4, front: 3.35,
        lane: { start: -7.05, roller: -2.05, jaws: -0.55, end: 8.05 },
        cams: [-7.35, -5.6, -3.85].map((x) => ({ x, z: 0.9 })),
        knobs: { cutoff: { x: -1.95, z: 0.9 }, resonance: { x: -0.35, z: 0.9 }, lfoDepth: { x: 5.65, z: 0.9 } },
        faders: spread(ENVELOPE, 1.05, 0.7, 0.9),
        lfo: { x: 4.2, z: 0.9 }, play: { x: 7.45, z: 0.95 },
        titles: [['Oszillatoren', -5.6, 2.82], ['Filter', -1.15, 2.82], ['Hüllkurve', 2.1, 2.82], ['LFO', 4.92, 2.82]],
      };
  }

  const middleOf = ({ front, back }) => (front + back) / 2;

  const cylinder = (radius, height) => new THREE.CylinderGeometry(radius, radius, height, 40);

  /* ---------- Gehäuse ---------- */

  function createCase(layout) {
    const { width, front, back, lane } = layout;
    const depth = front - back;
    const middle = middleOf(layout);
    const surface = material(BODY_COLOR);
    const dark = material(COLORS.darkInk);
    const group = new THREE.Group();
    group.add(
      solid(roundedBox(width, 1.2, depth, 0.5, 0.14), surface, { z: middle }),
      solid(roundedBox(width - 0.5, 0.35, depth - 0.5, 0.4, 0.05), material(COLORS.base, { roughness: 0.9 }), { y: -1.15, z: middle }),
      // Wanne unter dem Band
      solid(roundedBox(lane.end - lane.start + 0.6, 0.06, LANE.width + 0.5, 0.2, 0.02), material(COLORS.well, { roughness: 1 }), { x: (lane.start + lane.end) / 2, y: 0.03, z: LANE.z }),
      // Kopf, aus dem das rohe Band kommt
      solid(roundedBox(1.15, 2.5, LANE.width + 0.8, 0.3, 0.12), surface, { x: lane.start - 0.5, y: 2.5, z: LANE.z }),
      solid(roundedBox(0.1, 1.6, LANE.width + 0.2, 0.05, 0.02), dark, { x: lane.start + 0.06, y: LANE.y + 0.8, z: LANE.z }),
    );
    for (const x of [lane.roller, lane.jaws]) group.add(...createPortal(x));
    for (const side of [-1, 1]) {
      const z = LANE.z + side * (LANE.width / 2 + 0.24);
      group.add(solid(roundedBox(0.5, LANE.y - DRAPE.radius + 0.35, 0.22, 0.1, 0.04), surface, { x: lane.end, y: LANE.y - DRAPE.radius + 0.3, z }));
    }
    group.add(solid(cylinder(DRAPE.radius - LANE.thickness, LANE.width + 0.36).rotateX(Math.PI / 2), dark, { x: lane.end, y: LANE.y - DRAPE.radius - LANE.thickness / 2, z: LANE.z }));
    return group;
  }

  /** Zwei Pfosten mit Querbalken, dazwischen läuft das Band durch. */
  function createPortal(x) {
    const surface = material(COLORS.darkInk);
    const height = 3.25;
    const posts = [-1, 1].map((side) => (
      solid(roundedBox(0.42, height, 0.26, 0.1, 0.05), surface, { x, y: height, z: LANE.z + side * (LANE.width / 2 + 0.36) })));
    return [...posts, solid(roundedBox(0.42, 0.24, LANE.width + 0.98, 0.1, 0.05), surface, { x, y: height + 0.02, z: LANE.z })];
  }

  function createCasePrint(layout) {
    const { width, front, back, titles, faders, knobs, play, cams, lfo } = layout;
    const depth = front - back;
    const middle = middleOf(layout);
    const print = createPrint(width, depth, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      const label = (text, x, z, size, options) => printText(pen, text, x, z - middle, size, { align: 'center', ...options });
      titles.forEach(([text, x, z]) => label(text, x, z, 0.44, { weight: 800 }));
      cams.forEach(({ x, z }, index) => label(String(index + 1), x, z + 1.22, 0.3));
      ENVELOPE.forEach((name) => label(name[0].toUpperCase(), faders[name].x, faders[name].z + 1.22, 0.3));
      label('Cutoff', knobs.cutoff.x, knobs.cutoff.z + 1.22, 0.3);
      label('Resonanz', knobs.resonance.x, knobs.resonance.z + 1.22, 0.3);
      label('Ziel', lfo.x, lfo.z + 1.22, 0.3);
      label('Stärke', knobs.lfoDepth.x, knobs.lfoDepth.z + 1.22, 0.3);
      label('Start', play.x, play.z + 1.17, 0.3);
    });
    print.position.set(0, 0.004, middle);
    return print;
  }

  const createBackPrint = ({ width, back }) => kit.createBackPrint(width, back, 'Klangwalzwerk', 'Roh rein, rund raus.');

  function createUnderside(layout) {
    const plate = createNameplate(9.4, '3 Oszillatoren, 1 Filter', [
      'Aus vier Bauteilen entstehen unzählige Klänge.', 'Der Rest ist Geschmack.']);
    plate.position.set(0, -1.512, middleOf(layout));
    return plate;
  }

  /* ---------- Kurvenscheiben ---------- */

  // Rauschen braucht am Umfang einen Anschluss ohne Sprung, deshalb eine eigene, geschlossene Kurve.
  const camCurve = (wave) => (wave === 'noise'
    ? (phase) => 0.5 * Math.sin(phase * TAU * 17) + 0.5 * Math.sin(phase * TAU * 29 + 2) : CURVES[wave]);

  /** Eine Umdrehung ist eine Schwingung: Der Abstand vom Mittelpunkt ist die Höhe der Welle. */
  function createCamGeometry(wave) {
    const curve = camCurve(wave);
    const points = Array.from({ length: 240 }, (_, index) => {
      const phase = index / 240;
      const radius = CAM_RADIUS * (0.74 + 0.24 * curve(phase));
      return new THREE.Vector2(Math.cos(phase * TAU) * radius, Math.sin(phase * TAU) * radius);
    });
    return new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: 0.34, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2 })
      .rotateX(-Math.PI / 2);
  }

  function createCam({ x, z }, index) {
    const group = new THREE.Group();
    const surface = material(CAM_COLORS[index]);
    const disc = solid(createCamGeometry('sine'), surface, { y: 0.1 });
    disc.userData = { action: 'wave', index, gesture: 'press' };
    const well = solid(cylinder(CAM_RADIUS + 0.1, 0.03), material(COLORS.well, { roughness: 1 }), { y: 0.012 });
    group.add(well, disc, solid(cylinder(0.13, 0.62), material(COLORS.darkInk), { y: 0.31 }));
    group.position.set(x, 0, z);
    return { group, disc, surface, wave: 'sine' };
  }

  /* ---------- Walze und Backen ---------- */

  function createRoller({ lane }) {
    const brass = material(BRASS, { metalness: 0.5, roughness: 0.3 });
    const group = new THREE.Group();
    const barrel = solid(cylinder(ROLLER.radius, LANE.width + 0.12).rotateX(Math.PI / 2), brass);
    const spindle = solid(cylinder(0.11, 2.1), brass, { y: ROLLER.radius + 1 });
    const handle = solid(new THREE.SphereGeometry(0.24, 24, 16), material('#d9481c'), { y: ROLLER.radius + 2.1 });
    group.add(barrel, spindle, handle);
    group.children.forEach((mesh) => { mesh.userData = { action: 'parameter', name: 'cutoff', gesture: 'dial' }; });
    group.position.set(lane.roller, LANE.y, LANE.z);
    return group;
  }

  function createJaws({ lane }) {
    const surface = material(COLORS.ink);
    const blade = () => solid(roundedBox(0.24, JAW.height, LANE.width + 0.14, 0.08, 0.04), surface, { x: lane.jaws, z: LANE.z });
    return { upper: blade(), lower: blade() };
  }

  /* ---------- Schieber und LFO-Rad ---------- */

  function createFader(name, { x, z }) {
    const group = new THREE.Group();
    const cap = solid(roundedBox(0.5, 0.34, FADER.capDepth, 0.08, 0.05), material(COLORS.ink), { y: 0.4 });
    const line = solid(new THREE.BoxGeometry(0.4, 0.012, 0.05), material(COLORS.darkInk), { y: 0.406 });
    group.add(solid(roundedBox(0.16, 0.05, FADER.travel + 0.5, 0.07, 0.01), material(COLORS.well, { roughness: 1 }), { y: 0.02 }), cap, line);
    [cap, line].forEach((mesh) => { mesh.userData = { action: 'parameter', name, gesture: 'dial' }; });
    group.position.set(x, 0, z);
    return { name, group, cap, line };
  }

  function createLfoWheel({ x, z }) {
    const group = new THREE.Group();
    const wheel = new THREE.Group();
    const disc = solid(cylinder(0.64, 0.24), material(COLORS.darkInk), { y: 0.14 });
    const pin = solid(cylinder(0.14, 0.36), material('#ef8f95'), { y: 0.42 });
    [disc, pin].forEach((mesh) => { mesh.userData = { action: 'lfoTarget', gesture: 'press' }; });
    wheel.add(disc, pin);
    group.add(wheel);
    group.position.set(x, 0, z);
    return { group, wheel, disc, pin };
  }

  /* ---------- Band ---------- */

  /** Mittellinie des Bands: gerade über die Maschine, rechts über die Kante nach unten. */
  function pathAt(lane, distance) {
    const straight = lane.end - lane.start;
    if (distance <= straight) return { x: lane.start + distance, y: LANE.y, normalX: 0, normalY: 1 };
    const quarter = (Math.PI / 2) * DRAPE.radius;
    const angle = Math.min((distance - straight) / DRAPE.radius, Math.PI / 2);
    const fall = Math.max(0, distance - straight - quarter);
    return {
      x: lane.end + Math.sin(angle) * DRAPE.radius,
      y: LANE.y - (1 - Math.cos(angle)) * DRAPE.radius - fall,
      normalX: Math.sin(angle), normalY: Math.cos(angle),
    };
  }

  /**
   * Das Band, vom Kopf bis über die Kante.
   * `heights` ist länger als das Band: Im Hochformat fehlt links und rechts ein Stück.
   */
  function createBand({ lane }) {
    const before = Math.round((lane.jaws - lane.start) / STEP);
    const length = lane.end - lane.start + (Math.PI / 2) * DRAPE.radius + DRAPE.drop;
    const count = Math.min(Math.round(length / STEP), before + COUNTS.output);
    const offset = COUNTS.raw + COUNTS.squeeze - before;
    const path = Array.from({ length: count }, (_, index) => pathAt(lane, index * STEP));
    const strip = createStrip({
      count, back: LANE.z - LANE.width / 2, front: LANE.z + LANE.width / 2, thickness: LANE.thickness,
      material: material(BAND_COLOR, { roughness: 0.32, side: THREE.DoubleSide }),
    });
    const centers = new Float32Array(count * 2);

    function draw(heights) {
      path.forEach(({ x, y, normalX, normalY }, i) => {
        const height = heights[offset + i];
        centers[2 * i] = x + normalX * height;
        centers[2 * i + 1] = y + normalY * height;
      });
      strip.draw(centers);
    }

    return { mesh: strip.mesh, draw };
  }

  Studio.millParts = {
    LANE, ROLLER, JAW, FADER, PIN_REACH, ENVELOPE, CAM_COLORS,
    createLayout, createCase, createCasePrint, createBackPrint, createUnderside, createCam, createCamGeometry,
    createRoller, createJaws, createFader, createLfoWheel, createBand,
  };
})();
