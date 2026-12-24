/* Bauteile des Pults: Maße, Gehäuse, Plattenteller, Schieberegler, Drehknöpfe, Tasten und Bildschirm. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, createNameplate, createBackPrint, createKey, createKnob, canvasTexture } = Studio.kit;

  const FULL_TURN = Math.PI * 2;
  const BEATS_PER_TURN = 4; // eine Umdrehung ist ein Takt
  const DESK = { width: 17, depth: 7.8, height: 1.35 };
  const PLATTER = { radius: 2.12, height: 0.22, x: 4.9, z: -1.25, labelRadius: 0.86 };
  const PAD = { dimmed: 0.62, size: 0.8, pitch: 0.95, rows: [1.8, 2.85] };
  const OUTER = 7.72; // Tempo, Start und Sync außen
  const CHANNEL = 1.2;
  const KNOB_ROWS = { high: -3, mid: -2.05, low: -1.1, filter: -0.12 };
  const FADER = { z: 1.5, length: 1.45 };
  const TEMPO = { z: -1.45, length: 2.9 };
  const CROSS = { z: 3.12, length: 2 };
  const SCREEN = { width: 13.4, tilt: 0.86, y: 0.62, z: -4.75 };
  const LABELS = { high: 'Höhen', mid: 'Mitten', low: 'Tiefen', filter: 'Filter' };

  /** Seite eines Decks: A links, B rechts. */
  const sideOf = (deck) => (deck === 'a' ? -1 : 1);

  /** Plätze der zehn Tasten eines Decks, von links nach rechts und hinten nach vorn. */
  function padPosition(deck, index) {
    const column = index % 5;
    return { x: sideOf(deck) * PLATTER.x + (column - 2) * PAD.pitch, z: PAD.rows[Math.floor(index / 5)] };
  }

  function createCase() {
    const group = new THREE.Group();
    const shell = createSolid(roundedBox(DESK.width, DESK.height, DESK.depth, 0.6, 0.14), createMaterial(COLORS.body));
    const mixer = createSolid(roundedBox(4.3, 0.1, DESK.depth - 0.5, 0.3, 0.04), createMaterial('#4d3044'), { y: 0.05 });
    const base = createSolid(roundedBox(DESK.width - 0.6, 0.4, DESK.depth - 0.6, 0.5, 0.05), createMaterial(COLORS.base, { roughness: 0.9 }), { y: -DESK.height + 0.05 });
    group.add(shell, mixer, base);
    return group;
  }

  function createCasePrint() {
    const print = createPrint(DESK.width, DESK.depth, (pen) => {
      pen.fillStyle = COLORS.ink;
      Object.entries(KNOB_ROWS).forEach(([name, z]) => printText(pen, LABELS[name], 0, z + 0.08, 0.26, { align: 'center', maxWidth: 1.3 }));
      ['a', 'b'].forEach((deck) => {
        const side = sideOf(deck);
        printText(pen, deck.toUpperCase(), side * CHANNEL * 0.42, FADER.z + 0.2, 0.62, { align: 'center', weight: 850 });
        printText(pen, 'Tempo', side * OUTER, TEMPO.z - TEMPO.length / 2 - 0.42, 0.24, { align: 'center' });
        // Nullstellung des Tempos
        pen.fillRect(side * OUTER - 0.42, TEMPO.z - 0.015, 0.84, 0.03);
      });
    });
    print.position.y = 0.056;
    return print;
  }

  function createUnderside() {
    const plate = createNameplate(8.6, 'Auflegen', ['Zwei Decks, ein Mischpult, neun Effekte.', 'Bitte erst die Platten herunternehmen.']);
    plate.position.y = -DESK.height - 0.36;
    return plate;
  }

  function createBrand() {
    return createBackPrint(DESK.width, -DESK.depth / 2, 'Auflegen', 'Die Tanzfläche hört mit.', COLORS.ink);
  }

  /** Drehender Teller mit Platte und Aufkleber. */
  function createPlatter(deck, track) {
    const group = new THREE.Group();
    const rim = createSolid(new THREE.CylinderGeometry(PLATTER.radius + 0.12, PLATTER.radius + 0.12, 0.16, 96), createMaterial(track.color, { roughness: 0.35 }), { y: 0.08 });
    const vinyl = createSolid(new THREE.CylinderGeometry(PLATTER.radius, PLATTER.radius, PLATTER.height, 96), createMaterial('#1f1019', { roughness: 0.38, clearcoat: 0.7 }), { y: 0.06 + PLATTER.height / 2 });
    const top = 0.06 + PLATTER.height;
    const face = createPrint(PLATTER.radius * 2, PLATTER.radius * 2, (pen) => {
      pen.strokeStyle = 'rgba(240, 226, 196, 0.13)';
      pen.lineWidth = 0.012;
      for (let radius = PLATTER.labelRadius + 0.16; radius < PLATTER.radius - 0.08; radius += 0.085) {
        pen.beginPath();
        pen.arc(0, 0, radius, 0, FULL_TURN);
        pen.stroke();
      }
      pen.fillStyle = track.color;
      pen.beginPath();
      pen.arc(0, 0, PLATTER.labelRadius, 0, FULL_TURN);
      pen.fill();
      // Der Strich zeigt die Eins: Er steht hinten, wenn ein Takt beginnt.
      pen.fillStyle = COLORS.ink;
      pen.fillRect(-0.055, -PLATTER.radius + 0.06, 0.11, PLATTER.radius - PLATTER.labelRadius - 0.1);
      pen.fillStyle = COLORS.darkInk;
      printText(pen, track.name, 0, -0.26, 0.3, { align: 'center', weight: 850, maxWidth: 1.3 });
      printText(pen, `${track.tempo} BPM`, 0, 0.36, 0.23, { align: 'center', maxWidth: 1.2 });
      printText(pen, track.key, 0, 0.62, 0.18, { align: 'center' });
    });
    face.position.y = top + 0.004;
    const pin = createSolid(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 20), createMaterial('#d8c9b0', { roughness: 0.2, metalness: 0.8 }), { y: top + 0.12 });
    group.add(rim, vinyl, face, pin);
    group.position.set(sideOf(deck) * PLATTER.x, 0, PLATTER.z);
    return { group, vinyl, rim };
  }

  /** Schieberegler. `isAcross` läuft von links nach rechts, sonst von vorn nach hinten. */
  function createFader({ x, z, length, color, isAcross = false }) {
    const group = new THREE.Group();
    const slot = createSolid(new THREE.BoxGeometry(0.12, 0.03, length + 0.3), createMaterial(COLORS.well, { roughness: 1 }), { y: 0.066 });
    const cap = createSolid(roundedBox(0.66, 0.34, 0.4, 0.1, 0.06), createMaterial(color), { y: 0.42 });
    const line = createSolid(new THREE.BoxGeometry(0.5, 0.02, 0.05), createMaterial(COLORS.darkInk), { y: 0.425 });
    const handle = new THREE.Group();
    handle.add(cap, line);
    group.add(slot, handle);
    group.position.set(x, 0, z);
    if (isAcross) group.rotation.y = Math.PI / 2;
    return {
      group, parts: [cap, line],
      /** @param {number} share 0 vorn oder links, 1 hinten oder rechts */
      show(share) { handle.position.z = (isAcross ? share - 0.5 : 0.5 - share) * length; },
    };
  }

  function createDial({ x, z, radius, color }) {
    const knob = createKnob({ x, z, radius });
    knob.position.y = 0.05;
    if (color) knob.children[0].material.color.set(color);
    return {
      group: knob, parts: knob.children,
      /** @param {number} value -1 bis 1 */
      show(value) { knob.rotation.y = -value * Math.PI * 0.75; },
    };
  }

  /** Taste mit Beschriftung. `isOn` lässt sie leuchten. */
  function createPad({ x, z, label, color }) {
    const key = createKey({
      size: PAD.size, color, hasLamp: false,
      drawCap(pen) {
        pen.fillStyle = COLORS.darkInk;
        pen.fontStretch = 'extra-condensed';
        printText(pen, label, 0, 0.09, 0.3, { align: 'center', maxWidth: PAD.size * 0.9, weight: 800 });
      },
    });
    key.material.color.multiplyScalar(PAD.dimmed); // ausgeschaltet matter, damit man „an“ sofort sieht
    key.root.position.set(x, 0, z);
    return Object.assign(key, { press: 0, isOn: false });
  }

  /* ---------- Platzhalter für fehlende Teile ---------- */

  /** Umriss eines Teils wie 'a.fader': Kreis mit `radius` oder Rechteck mit `width` und `depth`. */
  function outlineOf(name, padNames) {
    if (name === 'cross') return { x: 0, z: CROSS.z, width: CROSS.length + 0.5, depth: 0.72 };
    const [deck, part] = name.split('.');
    const side = sideOf(deck);
    if (part === 'platter') return { x: side * PLATTER.x, z: PLATTER.z, radius: PLATTER.radius };
    if (part === 'fader') return { x: side * CHANNEL, z: FADER.z, width: 0.72, depth: FADER.length + 0.5 };
    if (part === 'pitch') return { x: side * OUTER, z: TEMPO.z, width: 0.72, depth: TEMPO.length + 0.4 };
    if (part in KNOB_ROWS) return { x: side * CHANNEL, z: KNOB_ROWS[part], radius: 0.34 };
    const place = part === 'play' || part === 'sync' ? { x: side * OUTER, z: PAD.rows[part === 'play' ? 0 : 1] } : padPosition(deck, padNames.indexOf(part));
    return { ...place, width: PAD.size, depth: PAD.size };
  }

  /** Gestrichelte Umrisse, damit ein halb leeres Pult nicht wie ein Fehler aussieht. */
  function createPlaceholders(padNames) {
    let pen;
    const print = createPrint(DESK.width, DESK.depth, (context) => { pen = context; });
    print.position.y = 0.058;

    /** @param {{ name: string, label: string }[]} missing `label` steht im Umriss */
    function show(missing) {
      pen.clearRect(-DESK.width / 2, -DESK.depth / 2, DESK.width, DESK.depth);
      pen.strokeStyle = pen.fillStyle = 'rgba(240, 226, 196, 0.62)';
      pen.lineWidth = 0.035;
      pen.setLineDash([0.13, 0.1]);
      missing.forEach(({ name, label }) => {
        const { x, z, radius, width, depth } = outlineOf(name, padNames);
        pen.beginPath();
        if (radius) pen.arc(x, z, radius, 0, FULL_TURN);
        else pen.roundRect(x - width / 2, z - depth / 2, width, depth, 0.14);
        pen.stroke();
        const size = Math.min(1.5, (radius ? radius * 2 : Math.min(width, depth)) * 0.52);
        printText(pen, label, x, z + size * 0.36, size, { align: 'center', weight: 800 });
      });
      print.material.map.needsUpdate = true;
    }

    return { print, show };
  }

  function createScreen({ canvas, aspect }) {
    const height = SCREEN.width / aspect;
    const group = new THREE.Group();
    const texture = canvasTexture(canvas);
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    const frame = createSolid(roundedBox(SCREEN.width + 0.5, 0.3, height + 0.5, 0.25, 0.08).rotateX(Math.PI / 2), createMaterial(COLORS.base));
    const picture = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    picture.position.z = 0.01;
    group.add(frame, picture);
    group.position.set(0, SCREEN.y, SCREEN.z);
    group.rotation.x = -SCREEN.tilt;
    return { group, frame, texture };
  }

  Studio.deskParts = {
    BEATS_PER_TURN, DESK, PLATTER, PAD, OUTER, CHANNEL, KNOB_ROWS, FADER, TEMPO, CROSS, sideOf, padPosition,
    createCase, createCasePrint, createUnderside, createBrand, createPlatter, createFader, createDial, createPad, createPlaceholders, createScreen,
  };
})();
