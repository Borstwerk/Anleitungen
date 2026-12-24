/* Bauteile der Tonbandmaschine. Die Spulen sind ihre Augen, das Band ist ihr Mund. Das Bedienfeld liegt bei y = 0. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { reelMap } = Studio;
  const { COLORS, createMaterial, createSolid, createPrint, printText, orientPrint, createKnob, createStrip, createBackPrint, createNameplate } = Studio.kit;
  const { RIGHT, FRONT, DOWN, block, ball, disc, label, pivot } = Studio.shapes;

  const CASE = { width: 11.6, depth: 4.5, height: 1 };
  const PANEL = { width: 11, height: 5.35, depth: 0.9, z: -1.15 }; // `z` ist die Vorderseite
  const LEAN = -0.1; // Die Rückwand lehnt sich etwas zurück.
  const METER = { x: -4.4, z: 1.05, width: 2.2, height: 1.5, sweep: 0.85 };
  const KNOB = { x: 4.4, z: 1.15, radius: 0.62, turn: 2.35 };
  const KEYS = [['rec', 'Aufnahme', -2.5, '#e2574c'], ['music', 'Musik ab', -1.25, '#f0ac1c'], ['change', 'Wechsel', 0, '#a9d6bf'], ['loop', 'Loop', 1.25, '#8fbcd6'], ['stop', 'Stopp', 2.5, '#f0e2c4']];
  const TAPE = { back: 0.12, front: 0.42, thickness: 0.035, points: 24 };
  const RINGS = 14; // so viele Stücke zeigt eine Spule höchstens
  const { BLANK } = reelMap;

  const wood = () => createMaterial(COLORS.body);

  /** Die Vorderseite liegt im Schatten der Sonne, deshalb leuchten ihre Farben ein wenig von selbst. */
  const createBright = (color, glow = 0.4, options = {}) => createMaterial(color, { emissive: color, emissiveIntensity: glow, ...options });

  function createCase() {
    const root = new THREE.Group();
    const back = CASE.depth / 2;
    const nameplate = createNameplate(6, 'Mitschnitt', ['Erst das Band, dann die Musik.', 'Rot ist nur das Licht, nicht die Nadel.']);
    nameplate.position.y = -CASE.height - 0.004;
    const title = label(3.4, 0.62, 'Band läuft', COLORS.ink, { x: 0, y: -0.48, z: back + 0.006 });
    root.add(createSolid(Studio.kit.roundedBox(CASE.width, CASE.height, CASE.depth, 0.5, 0.12), wood()), title, nameplate, createBackPrint(CASE.width, -back, 'Mitschnitt', 'Bitte nicht löschen'));
    return root;
  }

  /** Alles, was an der Rückwand hängt. Die Vorderseite liegt bei z = 0. */
  function createPanel() {
    const root = new THREE.Group();
    root.position.z = PANEL.z;
    root.rotation.x = LEAN;
    root.add(block(PANEL.width, PANEL.height + 0.3, PANEL.depth, createBright('#f0e2c4', 0.42, { roughness: 0.55 }), { y: PANEL.height, z: -PANEL.depth / 2 }, 0.12));
    const steel = createBright('#cbb9a5', 0.35, { roughness: 0.25 });
    const dark = createMaterial(COLORS.darkInk);
    [-1, 1].forEach((side) => {
      const { x, y, radius } = reelMap.ROLLER;
      root.add(disc(radius, 0.6, steel, { x: side * x, y, z: 0.3 }), disc(radius * 1.5, 0.07, dark, { x: side * x, y, z: 0.05 }));
    });
    // Die Köpfe hinter dem Band sehen aus wie Zähne.
    root.add(block(3.3, 0.72, 0.34, dark, { y: 1.02, z: 0.17 }, 0.12));
    [-0.95, 0, 0.95].forEach((x) => root.add(block(0.62, 0.5, 0.2, steel, { x, y: 0.93, z: 0.33 }, 0.1)));
    return root;
  }

  /* ---------- Spulen ---------- */

  /** Durchbrochene Scheibe mit drei Fenstern, wie bei einer echten Spule. */
  function createFlange(surface, z) {
    const { RADIUS, HUB } = reelMap;
    const shape = new THREE.Shape().absarc(0, 0, RADIUS, 0, Math.PI * 2);
    for (let i = 0; i < 3; i++) {
      const from = (i / 3) * Math.PI * 2 + 0.24;
      const to = from + (Math.PI * 2) / 3 - 0.48;
      const hole = new THREE.Path();
      hole.absarc(0, 0, RADIUS - 0.16, from, to, false);
      hole.absarc(0, 0, HUB + 0.1, to, from, true);
      hole.closePath();
      shape.holes.push(hole);
    }
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 48 });
    return createSolid(geometry, surface, { z });
  }

  /** Spule mit Auge in der Mitte. Das Auge dreht sich nicht mit. */
  function createReel(side) {
    const root = new THREE.Group();
    const spinner = new THREE.Group();
    root.position.set(side * reelMap.CENTER.x, reelMap.CENTER.y, 0);
    const surface = createMaterial('#3a2233', { roughness: 0.3 });
    spinner.add(createFlange(surface, 0.04), createFlange(surface, 0.5));
    const rings = Array.from({ length: RINGS }, (_, index) => {
      const depth = 0.36 - index * 0.004; // Außen liegt das Band eine Spur tiefer, sonst flimmern die Flächen.
      const ring = disc(1, depth, createBright(BLANK, 0.45, { roughness: 0.6, clearcoat: 0.1 }), { z: 0.1 + depth / 2 });
      ring.visible = false;
      return ring;
    });
    const white = createBright('#fff6e3', 0.5, { roughness: 0.2, clearcoat: 1 });
    const pupil = new THREE.Group();
    pupil.add(disc(0.25, 0.06, createMaterial(COLORS.darkInk, { roughness: 0.2, clearcoat: 1 }), {}), ball(0.06, white, { x: 0.09, y: 0.1, z: 0.03 }));
    root.add(spinner, ...rings, disc(reelMap.HUB, 0.3, white, { z: 0.5 }), pupil);

    /** @param {{ seconds: number, color: string }[]} pieces von innen nach außen */
    function setTape(pieces) {
      let total = 0;
      rings.forEach((ring, index) => {
        const piece = pieces[index];
        ring.visible = Boolean(piece);
        if (!piece) return;
        total += piece.seconds;
        const radius = reelMap.radiusOf(total);
        ring.scale.set(radius, 1, radius);
        [ring.material.color, ring.material.emissive].forEach((color) => color.set(piece.color));
      });
      return reelMap.radiusOf(total);
    }

    /** @param {{ x: number, y: number }} look Blickrichtung, je -1 bis 1 */
    function setLook({ x, y }, size) {
      pupil.position.set(x * 0.26, y * 0.26, 0.68);
      pupil.scale.setScalar(size);
    }
    return { root, spinner, setTape, setLook };
  }

  /** Das Band von einer Spule über die Rolle bis zur Mitte. */
  function createTape(side) {
    const surface = createBright(BLANK, 0.45, { roughness: 0.5, side: THREE.DoubleSide });
    const strip = createStrip({ count: TAPE.points, back: TAPE.back, front: TAPE.front, thickness: TAPE.thickness, material: surface });
    const centers = new Float32Array(TAPE.points * 2);
    const { ROLLER } = reelMap;

    function setRadius(radius) {
      const { from, to } = reelMap.tangentOf(side, radius);
      const bend = TAPE.points - 2;
      centers.set([from.x, from.y], 0);
      // Um die Rolle herum, dann waagerecht zur Mitte.
      for (let i = 1; i <= bend; i++) {
        const angle = ((i - 1) / (bend - 1)) * (Math.PI / 2);
        const reach = ROLLER.radius;
        centers.set([side * (ROLLER.x + Math.cos(angle) * reach), to.y - Math.sin(angle) * reach], i * 2);
      }
      centers.set([0, ROLLER.y - ROLLER.radius], (TAPE.points - 1) * 2);
      strip.draw(centers);
    }
    return { mesh: strip.mesh, setRadius, setColor(color) { [surface.color, surface.emissive].forEach((paint) => paint.set(color)); } };
  }

  /* ---------- Bedienfeld ---------- */

  function createMeter() {
    const { width, height, x, z, sweep } = METER;
    const root = new THREE.Group();
    root.position.set(x, 0, z);
    const head = new THREE.Group();
    head.rotation.x = -0.42;
    head.position.y = 0.08;
    const face = createPrint(width - 0.24, height - 0.24, (pen) => {
      const [w, h] = [width - 0.24, height - 0.24];
      pen.fillStyle = '#fff6e3';
      pen.fillRect(-w / 2, -h / 2, w, h);
      const [cy, r] = [h / 2 - 0.08, 0.86];
      const angleOf = (value) => -Math.PI / 2 - sweep + value * 2 * sweep;
      const arc = (from, to, color, thickness) => {
        pen.beginPath();
        pen.arc(0, cy, r, angleOf(from), angleOf(to));
        Object.assign(pen, { strokeStyle: color, lineWidth: thickness });
        pen.stroke();
      };
      arc(0, 0.75, COLORS.darkInk, 0.05);
      arc(0.75, 1, '#d23b2b', 0.13);
      pen.fillStyle = COLORS.darkInk;
      printText(pen, 'Pegel', w / 2 - 0.1, h / 2 - 0.1, 0.17, { align: 'right', weight: 800 });
    });
    orientPrint(face, RIGHT, FRONT, DOWN);
    Object.assign(face.material, { emissive: new THREE.Color('#ffffff'), emissiveMap: face.material.map, emissiveIntensity: 0.4 });
    face.position.set(0, height / 2, 0.306);
    const needle = pivot({ x: 0, y: 0.2, z: 0.33 }, createSolid(new THREE.BoxGeometry(0.045, 0.92, 0.03), createMaterial(COLORS.darkInk), { y: 0.66, z: 0.33 }));
    const lamp = ball(0.13, new THREE.MeshStandardMaterial({ color: '#5a1f1b', emissive: '#ff3b25', emissiveIntensity: 0, roughness: 0.3 }), { x: width / 2 - 0.3, y: height - 0.3, z: 0.31 });
    head.add(block(width, height, 0.6, wood(), { y: height }, 0.14), face, needle, lamp);
    root.add(head);
    return {
      root,
      /** @param {number} value 0 bis 1, ab 0,75 ist es rot */
      setNeedle(value) { needle.rotation.z = sweep - value * 2 * sweep; },
      setLamp(value) { lamp.material.emissiveIntensity = value; },
    };
  }

  function createLevelKnob() {
    const knob = createKnob(KNOB);
    knob.scale.setScalar(1.05);
    const print = createPrint(2, 2.1, (pen) => {
      pen.fillStyle = COLORS.ink;
      printText(pen, 'Pegel', 0, 1.02, 0.26, { align: 'center', weight: 750 });
      for (let i = 0; i <= 10; i++) {
        const angle = -Math.PI / 2 + (i / 10 - 0.5) * 2 * KNOB.turn;
        pen.beginPath();
        pen.arc(Math.cos(angle) * 0.84, Math.sin(angle) * 0.84, i % 5 ? 0.03 : 0.055, 0, Math.PI * 2);
        pen.fill();
      }
    });
    print.position.set(KNOB.x, 0.006, KNOB.z);
    return { root: knob, print, grips: knob.children, setLevel(value) { knob.rotation.y = (0.5 - value) * 2 * KNOB.turn; } };
  }

  Studio.machineParts = { CASE, PANEL, KEYS, createCase, createPanel, createReel, createTape, createMeter, createLevelKnob };
})();
