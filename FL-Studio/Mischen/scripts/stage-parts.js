/* Bauteile der Mischbühne: Bretterboden, Vorhang, Kulisse mit Pegelsonne, Bedienleiste und was an den Figuren hängt. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, shapes, limits } = Studio;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, orientPrint, createKey, createKnob, createPlayKey } = kit;
  const { block, rod, egg, disc, plate, polygon, label } = shapes;

  const BODY_COLOR = '#b3372f';
  const WOOD = '#d9a464';
  const CURTAIN = '#c4392f';
  const MUD = '#5d3b22';
  const DIAL = { radius: 1.7, floor: -30, top: 6, sweep: 1.15 }; // Dezibel und Bogenmaß zu jeder Seite

  /** `floor` ist die Spielfläche. Links nach rechts ist das Panorama, hinten nach vorn die Lautstärke. */
  function createLayout(isPortrait) {
    if (isPortrait) {
      return {
        isPortrait, width: 11.4, back: -7.2, front: 6.4, keySize: 1.5, scale: 1.12,
        floor: { left: -4.3, right: 4.3, back: -4.8, front: 2.6 }, bar: 4.7, keys: { play: 4.1, limiter: -4.1, mono: -1.9, drive: 0.9 },
      };
    }
    return {
      isPortrait, width: 16.4, back: -5.4, front: 5, keySize: 1.2, scale: 1.24,
      floor: { left: -6.6, right: 6.6, back: -3.4, front: 2 }, bar: 3.85, keys: { play: 6.9, limiter: -6.9, mono: -5.1, drive: -3 },
    };
  }

  /* ---------- Gehäuse und Boden ---------- */

  function createCase({ width, front, back }) {
    const depth = front - back;
    const middle = (front + back) / 2;
    const group = new THREE.Group();
    group.add(
      createSolid(roundedBox(width, 1.1, depth, 0.5, 0.14), createMaterial(BODY_COLOR), { z: middle }),
      createSolid(roundedBox(width - 0.5, 0.4, depth - 0.5, 0.4, 0.05), createMaterial(COLORS.base, { roughness: 0.9 }), { y: -1.05, z: middle }),
    );
    return group;
  }

  /** Dielen mit Mittellinie. Die Beschriftung erklärt, was der Platz bedeutet. */
  function createFloor({ floor, width, back, isPortrait }) {
    const depth = floor.front + 0.85 - (back + 0.5);
    const middle = (floor.front + 0.85 + back + 0.5) / 2;
    const print = createPrint(width - 1, depth, (pen) => {
      const half = (width - 1) / 2;
      pen.fillStyle = WOOD;
      pen.fillRect(-half, -depth / 2, width - 1, depth);
      pen.strokeStyle = '#a87436';
      pen.lineWidth = 0.035;
      for (let x = -half; x <= half; x += (width - 1) / 14) {
        pen.beginPath();
        pen.moveTo(x, -depth / 2);
        pen.lineTo(x, depth / 2);
        pen.stroke();
      }
      pen.strokeStyle = COLORS.darkInk;
      pen.setLineDash([0.25, 0.2]);
      pen.lineWidth = 0.05;
      pen.beginPath();
      pen.moveTo(0, -depth / 2 + 0.7);
      pen.lineTo(0, depth / 2 - 0.95);
      pen.stroke();
      pen.fillStyle = COLORS.darkInk;
      const size = isPortrait ? 0.5 : 0.42;
      const write = (text, x, z, align) => printText(pen, text, x, z, size, { weight: 800, align });
      write('laut', 0, depth / 2 - 0.4, 'center');
      write('links', -half + 0.25, depth / 2 - 0.4, 'left');
      write('rechts', half - 0.25, depth / 2 - 0.4, 'right');
    });
    print.position.set(0, 0.006, middle);
    return print;
  }

  function createBarPrint({ width, front, floor, keys, bar, keySize, isPortrait }) {
    const depth = front - floor.front - 0.9;
    const middle = (front + floor.front + 0.9) / 2;
    const print = createPrint(width, depth, (pen) => {
      pen.fillStyle = COLORS.ink;
      const caption = (text, x) => printText(pen, text, x, bar - middle + keySize / 2 + 0.42, 0.36, { weight: 700, maxWidth: keySize + 0.6, align: 'center' });
      caption('Limiter', keys.limiter);
      caption('Mono', keys.mono);
      caption('Gain', keys.drive);
      caption('Start', keys.play);
      if (!isPortrait) printText(pen, 'Mischbühne', 1.9, bar - middle + 0.42, 1.25, { weight: 900, maxWidth: 7, align: 'center' });
    });
    print.position.set(0, 0.004, middle);
    return print;
  }

  const createBackPrint = ({ width, back }) => kit.createBackPrint(width, back, 'Mischen', 'Hinter der Bühne ist alles gleich laut.', COLORS.ink);

  function createUnderside({ width, front, back }) {
    const nameplate = kit.createNameplate(Math.min(6.4, width - 2), 'Mischbühne 12', ['Sechs Rollen, eine Hauptrolle.', 'Bitte nicht alle gleichzeitig nach vorn.']);
    nameplate.position.set(0, -1.454, (front + back) / 2);
    return nameplate;
  }

  /* ---------- Vorhang und Kulisse ---------- */

  /** Stoff in Falten, hängt von `height` bis zum Boden. */
  function createCurtain(x, z, width, height) {
    const cloth = createMaterial(CURTAIN, { roughness: 0.8, clearcoat: 0 });
    const folds = Math.round(width / 0.36);
    const group = new THREE.Group();
    group.add(...Array.from({ length: folds }, (_, index) => rod(0.23, height, cloth, { x: x + (index - (folds - 1) / 2) * 0.36, y: height / 2, z: z + (index % 2) * 0.12 })));
    return group;
  }

  /** Lage eines Pegels auf der Anzeige: 0 ist oben, negativ links. */
  const dialAngle = (decibels) => {
    const share = (Math.min(Math.max(decibels, DIAL.floor), DIAL.top) - DIAL.floor) / (DIAL.top - DIAL.floor);
    return (share * 2 - 1) * DIAL.sweep;
  };

  function drawDial(pen) {
    const point = (decibels, radius) => [Math.sin(dialAngle(decibels)) * radius, -Math.cos(dialAngle(decibels)) * radius];
    const arc = (from, to, color) => {
      pen.strokeStyle = color;
      pen.lineWidth = 0.16;
      pen.beginPath();
      pen.arc(0, 0, 1.38, dialAngle(from) - Math.PI / 2, dialAngle(to) - Math.PI / 2);
      pen.stroke();
    };
    arc(DIAL.floor, 0, COLORS.darkInk);
    arc(0, DIAL.top, '#c4231a');
    pen.fillStyle = COLORS.darkInk;
    [-24, -12, -6, 0].forEach((decibels) => {
      const [x, y] = point(decibels, 1.08);
      printText(pen, decibels ? `−${-decibels}` : '0', x, y + 0.1, 0.27, { weight: 800, align: 'center' });
    });
    printText(pen, 'Master', 0, -0.32, 0.27, { weight: 800, align: 'center' });
  }

  /** Die Kulisse steht im Gegenlicht. Sie leuchtet etwas von selbst, sonst wäre sie fast schwarz. */
  const createPainted = (color) => createMaterial(color, { roughness: 0.8, clearcoat: 0.1, emissive: color, emissiveIntensity: 0.38 });

  /** Bemalte Rückwand. Die Sonne ist der Pegelmesser des Masters, der Stift davor der Limiter. */
  function createBackdrop({ width, back, isPortrait }) {
    const z = back + 0.75;
    const wide = isPortrait ? 8.4 : 10.6;
    const height = 3.7;
    const group = new THREE.Group();
    const sky = block(wide, height, 0.2, createPainted('#7db4d3'), { y: height, z }, 0.08);
    const front = z + 0.1;
    const hills = [['#3f7d5f', -wide * 0.27, 0.42], ['#5d9a7c', wide * 0.24, 0.36]].map(([color, x, scale]) => {
      const hill = plate(new THREE.Shape(new THREE.EllipseCurve(0, 0, 4.4 * scale * 1.5, 3.3 * scale, 0, Math.PI).getPoints(30)), 0.12, createPainted(color), { x, z: front + 0.2 });
      return hill;
    });
    const glow = { calm: new THREE.Color('#f3bd2e'), hot: new THREE.Color('#ff2a10') };
    const sunSurface = createMaterial('#f3bd2e', { emissive: '#f3bd2e', emissiveIntensity: 0.38 });
    const sunY = 1.5;
    const sun = plate(new THREE.Shape(new THREE.EllipseCurve(0, 0, DIAL.radius, DIAL.radius, 0, Math.PI * 2).getPoints(60)), 0.12, sunSurface, { y: sunY, z: front + 0.12 });
    const face = orientPrint(createPrint(DIAL.radius * 2, DIAL.radius * 2, drawDial), shapes.RIGHT, shapes.FRONT, shapes.DOWN);
    face.position.set(0, sunY, front + 0.135);
    const needle = new THREE.Group();
    needle.position.set(0, sunY, front + 0.18);
    needle.add(plate(polygon([-0.05, 0], [0.05, 0], [0.02, 1.42], [-0.02, 1.42]), 0.06, createMaterial('#c4231a'), {}), disc(0.13, 0.1, createMaterial(COLORS.darkInk), {}));
    const stopper = disc(0.1, 0.42, createMaterial(COLORS.darkInk), {
      x: Math.sin(dialAngle(-1) + 0.07) * 1.36, y: sunY + Math.cos(dialAngle(-1) + 0.07) * 1.36, z: front + 0.24,
    });
    const warning = label(2.1, 0.62, 'Übersteuert', '#fff6e3', { x: 0, y: 3.42, z: front + 0.03 }, '#c4231a');
    const sign = new THREE.Group(); // hängt hinten, deshalb umgedreht
    sign.add(label(6.4, 1.1, 'Bitte leise, hier wird gemischt.', COLORS.darkInk, { x: 0, y: 1.6, z: 0 }, '#f0e2c4'));
    sign.position.z = z - 0.14;
    sign.rotation.y = Math.PI;
    const braces = [-wide * 0.3, wide * 0.3].map((x) => {
      const brace = block(0.2, 2.2, 0.12, createMaterial(WOOD), { x, y: 2.1, z: z - 0.24 });
      brace.rotation.x = 0.1;
      return brace;
    });
    group.add(sky, sun, face, needle, stopper, warning, sign, ...hills, ...braces);
    const side = (width - wide) / 2 + 0.1;
    [-1, 1].forEach((direction) => group.add(createCurtain(direction * (width / 2 - side / 2 - 0.45), z + 0.05, side, height + 0.25)));
    const rail = rod(0.09, width - 0.9, createMaterial('#e9ab22', { metalness: 0.45, roughness: 0.3 }), { y: height + 0.25, z: z + 0.1 });
    rail.rotation.z = Math.PI / 2;
    group.add(rail);
    return {
      group, blockers: [sky, sun],
      /** @param {number} heat Glühen der Sonne von 0 bis 1 */
      show({ decibels, heat, isLimited }) {
        needle.rotation.z = -dialAngle(decibels);
        sunSurface.emissive.lerpColors(glow.calm, glow.hot, heat);
        sunSurface.emissiveIntensity = 0.38 + heat * 0.7;
        warning.visible = heat > 0.4;
        stopper.visible = isLimited;
      },
    };
  }

  /* ---------- Figuren ---------- */

  const HALO_RADII = [1.15, 1.45, 1.75];

  /** Eine Figur mit allem, was den Zustand ihrer Spur zeigt: Matsch, Gürtel, Hallbögen und Lichtkreis. */
  function createPerformer(name) {
    const root = new THREE.Group();
    const turntable = new THREE.Group();
    const figure = Studio.createFigure(name);
    const mudSurface = createMaterial(MUD, { roughness: 0.25, clearcoat: 1 });
    const mud = new THREE.Group();
    mud.add(...[[0, 0, 1.15, 1.0], [0.72, 0.42, 0.5, 0.42], [-0.8, 0.3, 0.42, 0.4], [0.2, 0.86, 0.46, 0.34], [-0.45, -0.7, 0.5, 0.4]]
      .map(([x, z, width, depth]) => egg([width, 0.17, depth], mudSurface, { x, y: 0.02, z })));
    const belt = createSolid(new THREE.TorusGeometry(0.93, 0.085, 12, 48), createMaterial('#e9ab22'), { y: 0.62 });
    belt.rotation.x = Math.PI / 2;
    const halo = HALO_RADII.map((radius) => {
      const material = new THREE.MeshBasicMaterial({ color: '#fff6e3', transparent: true, depthWrite: false });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.035, 8, 48, Math.PI), material);
      ring.position.set(0, 0.7, -0.35);
      return ring;
    });
    const spot = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.27, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6e3', transparent: true, depthWrite: false }));
    spot.position.y = 0.03;
    turntable.add(figure.group, belt, ...halo);
    root.add(mud, turntable, spot);
    const targets = [];
    figure.group.traverse((node) => {
      if (!node.isMesh) return;
      node.userData = { action: 'track', name, gesture: 'slide' };
      targets.push(node);
    });
    return { name, root, turntable, figure, mud, belt, halo, spot, targets };
  }

  /* ---------- Bedienleiste ---------- */

  function drawKeyIcon(pen, name, size) {
    const unit = size / 10;
    pen.fillStyle = COLORS.darkInk;
    if (name === 'limiter') {
      pen.fillRect(-3 * unit, -2.6 * unit, 6 * unit, 0.9 * unit);
      [-2.2, -0.4, 1.4].forEach((x, index) => pen.fillRect(x * unit, -1.1 * unit, 0.9 * unit, [3.4, 2.4, 3.4][index] * unit));
      return;
    }
    [-1.1, 1.1].forEach((x) => {
      pen.lineWidth = 0.6 * unit;
      pen.beginPath();
      pen.arc(x * unit, 0, 1.9 * unit, 0, Math.PI * 2);
      pen.stroke();
    });
  }

  function createControls({ keys, bar, keySize }) {
    const switches = ['limiter', 'mono'].map((name) => {
      const key = createKey({ size: keySize, color: '#a9d6bf', hasLamp: false, drawCap: (pen) => drawKeyIcon(pen, name, keySize) });
      key.root.position.set(keys[name], 0, bar);
      key.cap.userData = { action: name, gesture: 'press' };
      return Object.assign(key, { name, level: 0 });
    });
    const playKey = createPlayKey(keySize);
    playKey.root.position.set(keys.play, 0, bar);
    playKey.cap.userData = { action: 'play', gesture: 'press' };
    playKey.press = 0;
    const knob = createKnob({ x: keys.drive, z: bar, radius: keySize * 0.42 });
    knob.traverse((node) => { node.userData = { action: 'drive', gesture: 'dial' }; });
    return {
      switches, playKey, knob, roots: [...switches, playKey].map(({ root }) => root).concat(knob),
      targets: [...switches.map(({ cap }) => cap), playKey.cap, ...knob.children],
      turnKnob(drive) { knob.rotation.y = 2.3 - (drive / limits.drive.max) * 4.6; },
    };
  }

  Studio.stageParts = { createLayout, createCase, createFloor, createBarPrint, createBackPrint, createUnderside, createBackdrop, createPerformer, createControls };
})();
