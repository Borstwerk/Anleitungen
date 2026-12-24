/* Bauteile des Spiegelkabinetts in 3D: Spiegel mit Rahmen, Lampen und Spiegelbild, dazu das Bedienfeld. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, createMaterial, createPrint, printText, createNameplate, createBackPrint } = Studio.kit;
  const { block, box, ball, egg, rod, label } = Studio.shapes;
  const { approach, tracks, djEffects, beatChoices, ECHO_COUNT } = Studio;

  const FLOOR = -1.7;
  const FOOT = -0.95; // Boden im Spiegel
  const DEPTH = 2.6;
  const BACK = -2.9;
  const RIM = 0.42;
  const BULB_GAP = 0.72;
  const FIGURE_HEIGHT = 2.1; // Höhe einer Figur der Größe 1, ohne Arme
  const CONSOLE = { width: 18.4, depth: 3.5, y: -0.2, z: 0.75, tilt: 0.3 };
  const HALL_SHELLS = 3;
  const GLASS = { color: new THREE.Color('#d3eef2'), dark: new THREE.Color('#33475c'), light: 0.62 };

  /* ---------- Spiegel ---------- */

  /**
   * @param {object} options
   * @param {number} options.x Mitte, @param {number} options.width lichte Breite, @param {number} options.top Oberkante des Glases
   * @param {'a' | 'b'} options.deck
   * @param {string} options.hat, @param {number} options.size Größe der Figur
   * @param {number} options.stand Platz der Figur, von der Mitte aus
   * @param {boolean} options.hasEffects zeichnet auch Echo und Hall
   */
  function createMirror({ x, width, top, deck, hat, size, stand, hasEffects }) {
    const root = new THREE.Group();
    root.position.x = x;
    const height = top - FOOT;
    const front = BACK + DEPTH;
    const { color } = tracks[deck];
    const wood = createMaterial(COLORS.body, { roughness: 0.55 });
    const trim = createMaterial(color, { roughness: 0.35 });
    const glass = createMaterial(GLASS.color, { roughness: 0.25, emissive: GLASS.color, emissiveIntensity: 0 });
    const outer = width + 2 * RIM;
    const middle = BACK + DEPTH / 2;

    const bodies = [
      box(outer, FOOT - FLOOR, DEPTH, wood, { y: (FOOT + FLOOR) / 2, z: middle }),
      block(outer, RIM, DEPTH, wood, { y: top + RIM, z: middle }, 0.16),
      box(outer, height + RIM, 0.12, wood, { y: FOOT + height / 2, z: BACK }),
      ...[-1, 1].map((side) => box(RIM, height, DEPTH, wood, { x: side * (width + RIM) / 2, y: FOOT + height / 2, z: middle })),
    ];
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), glass);
    pane.position.set(0, FOOT + height / 2, BACK + 0.08);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(width, DEPTH - 0.1).rotateX(-Math.PI / 2), glass);
    ground.position.set(0, FOOT + 0.006, middle);
    const strip = 0.12;
    const trims = [
      box(width + strip, strip, strip, trim, { y: top, z: front }), box(width + strip, strip, strip, trim, { y: FOOT, z: front }),
      ...[-1, 1].map((side) => box(strip, height, strip, trim, { x: (side * width) / 2, y: FOOT + height / 2, z: front })),
    ];
    const sign = label(1.1, 0.66, deck.toUpperCase(), COLORS.darkInk, { x: -width / 2 + 0.55, y: FOOT - 0.36, z: front + 0.01 }, color);
    root.add(...bodies, pane, ground, ...trims, sign);

    const bulbs = createBulbs(width, height, front);
    root.add(bulbs.root);

    const place = [0, 0, 0, size, color, hat];
    const createImage = () => {
      const floor = Studio.createDanceFloor({ places: [place], arrival: [0], hasSteps: false });
      const [figure] = floor.figures;
      figure.traverse(({ material }) => {
        if (!material) return;
        material.emissive.copy(material.color);
        material.emissiveIntensity = 0.3;
      });
      root.add(floor.root);
      return { floor, figure, show: Studio.createDistortion(figure, FIGURE_HEIGHT) };
    };
    // Vom hintersten Echo nach vorn.
    const image = createImage();
    const echoes = Array.from({ length: hasEffects ? ECHO_COUNT : 0 }, createImage);
    const shells = Array.from({ length: hasEffects ? HALL_SHELLS : 0 }, () => {
      const shell = egg([1, 1, 1], new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }), { z: BACK + 0.4 });
      shell.castShadow = shell.receiveShadow = false;
      root.add(shell);
      return shell;
    });

    function drawFigure({ floor, figure, show }, { beat, scale, at, z, turn = 0, lean = 0 }, reflection, dt) {
      floor.update({ mood: reflection.isRunning || scale > 0.02 ? 'dance' : 'wait', beat, isCheering: false, energy: 0.6 }, dt);
      figure.visible = scale > 0.03;
      figure.position.set(at, FOOT, z);
      figure.scale.setScalar(size * scale);
      figure.rotation.set(0, turn, lean);
      if (figure.visible) show(reflection, size * scale);
    }

    /** @param {object} reflection Stand aus reflection.js */
    function show(reflection, dt) {
      const full = FIGURE_HEIGHT * size;
      const isEnding = reflection.spin > 0;
      drawFigure(image, {
        beat: reflection.beat, scale: reflection.size * (isEnding ? 1 - 0.85 * reflection.spin : 1),
        at: stand + reflection.shift * full, z: BACK + 1.5,
        turn: -reflection.spin * Math.PI * 6, lean: -reflection.fall * 1.35,
      }, reflection, dt);
      const room = width / 2 - stand;
      echoes.forEach((echo, index) => {
        const share = (index + 1) / (ECHO_COUNT + 0.35);
        const { beat, size: loud } = reflection.echoes[index];
        drawFigure(echo, { beat, scale: loud * (1 - 0.1 * index), at: stand + room * share ** 0.8, z: BACK + 1.05 - index * 0.14 }, reflection, dt);
      });
      shells.forEach((shell, index) => {
        const grow = 1.1 + index * 0.42 + 0.08 * Math.sin(reflection.beat * Math.PI + index);
        shell.visible = reflection.hall > 0.01;
        shell.material.opacity = reflection.hall * (0.34 - index * 0.08);
        shell.scale.set(0.72 * size * grow, size * grow, 0.3);
        shell.position.set(stand, FOOT + size, BACK + 0.55 - index * 0.12);
      });
      const light = reflection.isRunning || reflection.hall > 0.05 || reflection.echoes.some(({ size: loud }) => loud > 0.05) ? 1 : 0;
      const brightness = approach(glass.emissiveIntensity / GLASS.light, light, 9, dt);
      const isFading = Math.abs(brightness - light) > 0.004;
      glass.emissiveIntensity = brightness * GLASS.light;
      glass.color.lerpColors(GLASS.dark, GLASS.color, brightness);
      bulbs.show(reflection.isRunning ? Math.floor(reflection.beat) % 4 : null);
      return isFading;
    }

    return { root, bodies, show };
  }

  /** Oben zählen vier große Lampen den Takt, die kleinen am Rand sind Schmuck. */
  function createBulbs(width, height, front) {
    const root = new THREE.Group();
    const warm = createMaterial('#fff0c8', { roughness: 0.3, emissive: '#ffd98a', emissiveIntensity: 0.55 });
    const z = front + 0.06;
    const steps = Math.round(height / BULB_GAP);
    for (let step = 0; step <= steps; step++) {
      [-1, 1].forEach((side) => root.add(ball(0.11, warm, { x: side * (width + RIM) / 2, y: FOOT + (height * step) / steps, z })));
    }
    const count = Array.from({ length: 4 }, (_, index) => {
      const paint = createMaterial('#6b4a3c', { roughness: 0.3, emissive: index ? '#ffd98a' : '#ff6a3c', emissiveIntensity: 0 });
      const bulb = ball(index ? 0.24 : 0.3, paint, { x: (index - 1.5) * 0.95, y: FOOT + height + RIM / 2, z: z + 0.06 });
      root.add(bulb);
      return paint;
    });
    let shown = null;

    /** @param {number | null} beat Schlag im Takt, 0 bis 3 */
    function show(beat) {
      if (beat === shown) return;
      shown = beat;
      count.forEach((paint, index) => {
        paint.emissiveIntensity = index === beat ? 1.1 : 0;
        paint.color.set(index === beat ? (index ? '#fff0c8' : '#ff8a5c') : '#6b4a3c');
      });
    }

    return { root, show };
  }

  /** Podest für einen Song vor dem Spiegel, sonst verdeckt ihn das Bedienfeld. */
  const createPlinth = (x, height, color) => rod(0.72, height, createMaterial(color, { roughness: 0.6 }), { x, y: FLOOR + height / 2, z: 0 });

  /* ---------- Bedienfeld ---------- */

  const KEY = { size: 1.24, z: 0.86 };
  const LENGTH_KEY = { size: 0.82, z: -0.88 };
  const DIAL_Z = -0.8;
  const EFFECT_COLORS = { hold: '#f0e2c4', loop: '#a9d6bf', end: '#ee6a34' };
  const DIALS = [
    { name: 'fader', text: 'Lautstärke A', x: -8.1, color: tracks.a.color },
    { name: 'filter', text: 'Filter A', x: -4.1, color: '#8fbcd6' },
    { name: 'amount', text: 'Stärke', x: -1.05, color: null },
  ];

  /** Gekipptes Pult mit zwei Reihen: hinten Drehknöpfe und Länge, vorn die Effekte. */
  function createConsole() {
    const root = new THREE.Group();
    root.position.set(0, CONSOLE.y, CONSOLE.z + CONSOLE.depth / 2);
    root.rotation.x = CONSOLE.tilt;
    const body = block(CONSOLE.width, 0.5, CONSOLE.depth, createMaterial(COLORS.body, { roughness: 0.6 }), {}, 0.3);
    const keys = Studio.createKeyRow([
      ['a', 'A', -8.2, tracks.a.color],
      ...djEffects.map(({ name, label: text, pad = text, kind }, index) => [name, pad, -6.42 + index * 1.6, EFFECT_COLORS[kind]]),
      ['b', 'B', 8.2, tracks.b.color],
    ], { ...KEY, y: 0 });
    const lengths = Studio.createKeyRow(beatChoices.map(({ name, short }, index) => [name, short, 3.6 + index * 1.12, '#b9a3dc']), { ...LENGTH_KEY, y: 0 });
    const dials = new Map(DIALS.map(({ name, x, color }) => {
      const dial = Studio.deskParts.createDial({ x, z: DIAL_Z, radius: 0.42, color });
      dial.parts.forEach((part) => { part.userData = { action: 'dial', gesture: 'dial', name }; });
      return [name, dial];
    }));
    const print = createPrint(CONSOLE.width, 1.2, (pen) => {
      pen.fillStyle = COLORS.ink;
      DIALS.forEach(({ text, x }) => printText(pen, text, x + 0.68, 0.12, 0.34, { weight: 750 }));
      printText(pen, 'Länge', 1.75, 0.12, 0.34, { weight: 750 });
    });
    print.position.set(0, 0.006, LENGTH_KEY.z);
    root.add(body, print, ...keys.roots, ...lengths.roots, ...[...dials.values()].map(({ group }) => group));

    const rowOf = (name) => (keys.capOf(name) ? keys : lengths);
    return {
      root, body, dials,
      targets: [...keys.caps, ...lengths.caps, ...[...dials.values()].flatMap(({ parts }) => parts)],
      /** Teil, auf das der Pfeil zeigt. */
      partOf: (name) => rowOf(name).capOf(name) ?? dials.get(name)?.parts[0] ?? null,
      push: (name) => rowOf(name).push(name),
      light(lit) { [keys, lengths].forEach((row) => row.light(lit)); },
      update: (dt) => [keys, lengths].map((row) => row.update(dt)).some(Boolean),
    };
  }

  function createPrints() {
    const back = createBackPrint(18.6, BACK - 0.06, 'Spiegelkabinett', 'Eintritt frei, Austritt verzerrt', COLORS.ink);
    back.position.y = FOOT + 1.6;
    const plate = createNameplate(8.4, 'Spiegelkabinett', ['Neun Spiegel für einen Song', 'Einer reicht fast immer']);
    plate.position.set(0, FLOOR - 0.004, BACK + DEPTH / 2);
    return [back, plate];
  }

  Studio.mirrorParts = { createMirror, createPlinth, createConsole, createPrints };
})();
