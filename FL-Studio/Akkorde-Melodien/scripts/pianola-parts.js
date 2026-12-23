/* Bauteile des Selbstspielklaviers: Gehäuse, Tasten, schräges Notenpult, Papier und Spule mit Kurbel. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, roundedBox, createPrint, printText, orientPrint, createNameplate, createMaterial: material, createSolid: solid } = Studio.kit;

  const BODY_COLOR = '#8fc7ae';
  const BRASS = '#e0a83a';
  const KEY = {
    unit: 0.64, gap: 0.035, whiteLength: 3.5, blackLength: 2.2, blackWidth: 0.4,
    raised: 0.52, sunken: 0.2, blackRise: 0.44, dip: 0.055,
  };
  const PAPER_MARGIN = 0.55; // in weißen Tastenbreiten
  const PULT = { z: -0.15, y: 0.72, reach: 4.5, tail: 0.55, angle: Math.PI / 4 };
  const SPOOL_RADIUS = 0.55;
  /** Länge eines Takts auf dem Papier. */
  const BAR_LENGTH = 3.3;

  /** Punkt auf dem schrägen Pult: `s` nach oben entlang der Schräge, `lift` davon weg. */
  function onPult(s, lift = 0) {
    const along = Math.cos(PULT.angle);
    const across = Math.sin(PULT.angle);
    return { y: PULT.y + s * across + lift * along, z: PULT.z - s * along + lift * across };
  }

  /** Breite Bauform mit Bedienung links und rechts, für Hochformat mit Bedienung vor den Tasten. */
  function createLayout(range, isPortrait) {
    const keyboard = range.whites * KEY.unit;
    const back = -4.7;
    return isPortrait
      ? { isPortrait, keyboard, back, front: 5.9, width: keyboard + 1, play: { x: 5.7, z: 4.75 }, knob: { x: 3.5, z: 4.7, radius: 0.7 }, panel: 0, brand: { x: -6.7, z: 5.2, size: 0.62, maxWidth: 7.6 } }
      : { isPortrait, keyboard, back, front: 3.95, width: keyboard + 5, play: { x: keyboard / 2 + 1.25, z: 2.4 }, knob: { x: -keyboard / 2 - 1.25, z: 2.2, radius: 0.74 }, panel: 0.5, brand: null };
  }

  /* ---------- Gehäuse ---------- */

  function createCase(layout) {
    const group = new THREE.Group();
    const surface = material(BODY_COLOR);
    const depth = layout.front - layout.back;
    const middle = (layout.front + layout.back) / 2;
    group.add(
      solid(roundedBox(layout.width, 1.2, depth, 0.5, 0.14), surface, { z: middle }),
      solid(roundedBox(layout.width - 0.5, 0.35, depth - 0.5, 0.4, 0.05), material(COLORS.base, { roughness: 0.9 }), { y: -1.15, z: middle }),
      solid(new THREE.BoxGeometry(layout.keyboard, 0.02, KEY.whiteLength + 0.2), material(COLORS.well, { roughness: 1 }), { y: 0.005, z: KEY.whiteLength / 2 }),
      createPult(layout, surface),
    );
    if (layout.panel) {
      const width = (layout.width - layout.keyboard) / 2 - 0.12;
      for (const side of [-1, 1]) {
        const x = side * (layout.width / 2 - width / 2 - 0.02);
        group.add(solid(roundedBox(width, layout.panel + 0.1, KEY.whiteLength + 0.5, 0.35, 0.1), surface, { x, y: layout.panel, z: KEY.whiteLength / 2 }));
      }
    }
    return group;
  }

  /** Keil hinter den Tasten, darüber liegt das Papier. Oben bleibt Platz für die Spule. */
  function createPult(layout, surface) {
    const foot = onPult(-0.35, -0.12);
    const head = onPult(PULT.reach - 1.2, -0.12);
    const outline = new THREE.Shape([
      new THREE.Vector2(-foot.z, -0.1), new THREE.Vector2(-foot.z, foot.y),
      new THREE.Vector2(-head.z, head.y), new THREE.Vector2(-head.z + 0.2, 2.1),
      new THREE.Vector2(-layout.back - 0.25, 2.1), new THREE.Vector2(-layout.back - 0.25, -0.1),
    ]);
    const width = layout.keyboard + 0.5;
    const geometry = new THREE.ExtrudeGeometry(outline, { depth: width, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 4 });
    geometry.rotateY(Math.PI / 2).translate(-width / 2, 0, 0);
    return solid(geometry, surface);
  }

  function createCasePrint(layout) {
    const { play, knob, brand, width, panel } = layout;
    const depth = layout.front - layout.back;
    const middle = (layout.front + layout.back) / 2;
    const print = createPrint(width, depth, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      printText(pen, 'Tempo', knob.x, knob.z - middle + knob.radius + 0.42, 0.3, { align: 'center' });
      printText(pen, 'Start', play.x, play.z - middle + 1.1, 0.3, { align: 'center' });
      if (brand) printText(pen, 'Selbstspielklavier', brand.x, brand.z - middle, brand.size, { weight: 800, maxWidth: brand.maxWidth });
    });
    print.position.set(0, panel + 0.004, middle);
    return print;
  }

  function createBackPrint(layout) {
    const width = layout.keyboard;
    const print = createPrint(width, 1.9, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      printText(pen, 'Selbstspielklavier', -width / 2 + 0.3, 0.1, 1.15, { weight: 850, maxWidth: width - 0.6 });
      printText(pen, 'Früher saß hier ein Blasebalg. Heute reicht ein Browser.', -width / 2 + 0.36, 0.72, 0.4, { maxWidth: width - 0.6 });
    });
    orientPrint(print, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0));
    print.position.set(0, 1.1, layout.back + 0.16);
    return print;
  }

  function createUnderside(layout) {
    const plate = createNameplate(9.6, '36 Tasten, 24 Tonarten', [
      'Das Papier hat dem Piano Roll seinen Namen gegeben.', 'FL Studio legt die Rolle nur auf die Seite.']);
    plate.position.set(0, -1.512, (layout.front + layout.back) / 2);
    return plate;
  }

  /* ---------- Tasten ---------- */

  /** Der Drehpunkt liegt hinten, damit die Taste beim Drücken vorn eintaucht. */
  function createPianoKey({ note, isBlack, center }, whites) {
    const width = isBlack ? KEY.blackWidth : KEY.unit - KEY.gap;
    const length = isBlack ? KEY.blackLength : KEY.whiteLength;
    const height = isBlack ? 0.62 : 0.6;
    const surface = material(isBlack ? COLORS.darkInk : COLORS.ink, { roughness: 0.35 });
    const cap = solid(roundedBox(width, height, length, 0.07, 0.045), surface, { z: length / 2 });
    cap.userData = { action: 'note', note, gesture: 'press' };
    const label = createKeyLabel(isBlack);
    label.mesh.position.set(0, 0.006, length - (isBlack ? 0.34 : 0.42));
    const pivot = new THREE.Group();
    pivot.add(cap, label.mesh);
    pivot.position.x = (center - whites / 2) * KEY.unit;
    return { note, isBlack, pivot, cap, surface, label, level: KEY.sunken, press: 0 };
  }

  /** Notenname vorn auf der Taste, beim Grundton in einem Punkt. */
  function createKeyLabel(isBlack) {
    const size = isBlack ? 0.38 : 0.56;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const pen = canvas.getContext('2d');
    const texture = Studio.kit.canvasTexture(canvas);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }),
    );

    function draw(name, isRoot) {
      pen.clearRect(0, 0, 128, 128);
      if (isRoot) {
        pen.fillStyle = '#d9481c';
        pen.beginPath();
        pen.arc(64, 64, 62, 0, Math.PI * 2);
        pen.fill();
      }
      pen.fillStyle = isRoot || isBlack ? '#fff4dc' : COLORS.darkInk;
      pen.textAlign = 'center';
      const isLong = name.length > 2;
      pen.fontStretch = isLong ? 'ultra-condensed' : 'normal';
      pen.font = `750 ${isLong ? 72 : 74}px Anybody, sans-serif`;
      pen.fillText(name, 64, 90, 124);
      texture.needsUpdate = true;
    }

    return { mesh, draw };
  }

  /* ---------- Papier und Spule ---------- */

  /** Querschnitt des Papiers: aus dem Schlitz, übers Pult, um die Spule. `s` = 0 liegt an der Abtastleiste. */
  function paperProfile() {
    const lift = 0.02;
    const points = [];
    for (const s of [-PULT.tail, 0, PULT.reach]) points.push({ s, ...onPult(s, lift) });
    const center = onPult(PULT.reach, lift - SPOOL_RADIUS);
    const segments = 24;
    for (let i = 1; i <= segments; i++) {
      const turn = (i / segments) * Math.PI * 1.5;
      const angle = PULT.angle + turn;
      points.push({
        s: PULT.reach + turn * SPOOL_RADIUS,
        y: center.y + Math.sin(angle) * SPOOL_RADIUS,
        z: center.z + Math.cos(angle) * SPOOL_RADIUS,
      });
    }
    return { points, center };
  }

  function createPaper(layout, texture) {
    const half = layout.keyboard / 2 + PAPER_MARGIN * KEY.unit;
    const { points } = paperProfile();
    const positions = points.flatMap(({ y, z }) => [-half, y, z, half, y, z]);
    const uvs = points.flatMap(({ s }) => [0, s / (4 * BAR_LENGTH), 1, s / (4 * BAR_LENGTH)]);
    const indices = points.slice(1).flatMap((_, i) => [2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2]);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    // Das Hauptlicht kommt von hinten, deshalb leuchtet das Papier ein wenig selbst.
    const sheet = solid(geometry, new THREE.MeshStandardMaterial({
      map: texture, roughness: 0.85, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: texture, emissiveIntensity: 0.3,
    }));
    sheet.castShadow = false;
    return sheet;
  }

  /** Leiste, an der das Papier gelesen wird. */
  function createReadingBar(layout) {
    const bar = solid(new THREE.CapsuleGeometry(0.075, layout.keyboard + 0.5, 6, 16).rotateZ(Math.PI / 2), material(BRASS, { metalness: 0.5, roughness: 0.3 }));
    const { y, z } = onPult(0, 0.1);
    bar.position.set(0, y, z);
    return bar;
  }

  function createSpool(layout) {
    const { center } = paperProfile();
    const brass = material(BRASS, { metalness: 0.5, roughness: 0.3 });
    const group = new THREE.Group();
    const half = layout.keyboard / 2 + 0.42;
    const disc = (radius, width) => new THREE.CylinderGeometry(radius, radius, width, 40).rotateZ(Math.PI / 2);
    const wheel = new THREE.Group();
    wheel.position.set(0, center.y, center.z);
    wheel.add(solid(disc(SPOOL_RADIUS - 0.02, 2 * half), material('#f4e8cd', { roughness: 0.9 })));
    for (const side of [-1, 1]) wheel.add(solid(disc(0.86, 0.12), brass, { x: side * half }));
    wheel.add(
      solid(disc(0.13, 1.1), brass, { x: half + 0.5 }),
      solid(roundedBox(0.14, 0.24, 1.2, 0.06, 0.03), brass, { x: half + 0.98, y: 0.12, z: 0.45 }),
      solid(new THREE.CapsuleGeometry(0.15, 0.5, 8, 20).rotateZ(Math.PI / 2), material(COLORS.darkInk), { x: half + 1.4, z: 0.95 }),
    );
    group.add(wheel);
    for (const side of [-1, 1]) {
      const height = center.y - 1.9;
      group.add(solid(roundedBox(0.24, height, 0.7, 0.1, 0.05), material(BODY_COLOR), { x: side * (half + 0.24), y: center.y + 0.18, z: center.z }));
    }
    return { group, wheel };
  }

  Studio.pianolaParts = {
    KEY, BAR_LENGTH, SPOOL_RADIUS, PAPER_MARGIN,
    createLayout, createCase, createCasePrint, createBackPrint, createUnderside, createPianoKey, createPaper, createReadingBar, createSpool,
  };
})();
