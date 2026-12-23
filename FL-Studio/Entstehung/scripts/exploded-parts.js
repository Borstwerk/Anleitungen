/* Bauteile der zerlegten Maschine: Deckel, Tasten, Platine, Batterie, Bodenplatte und Prüfzettel. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, shapes, machineParts, codeMap, layerPrints } = Studio;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, orientPrint } = kit;
  const { RIGHT, UP } = shapes;

  const LID = 0.45; // Dicke des Deckels
  const TRAY = { height: 0.85, wall: 0.3, floor: 0.15 };
  const BATTERY = { width: 6.4, depth: 3.3, height: 0.46 };
  const PAPER = { width: 11.4, depth: 7.6 };
  /** Höhe jeder Schicht in der zusammengebauten Maschine, gemessen an ihrer Oberseite. */
  const REST = { ideas: 0, design: 0, code: -0.56, human: -0.68, rules: -LID, checks: -1.47 };

  /** Deckel mit Bildschirm, Lautsprecher, Drehknopf und den Schächten der Tasten. */
  function createLid(layout, keys, displayCanvas) {
    const group = new THREE.Group();
    const shell = createSolid(roundedBox(layout.width, LID, layout.depth, 0.6, 0.12), createMaterial(COLORS.body, { roughness: 0.5 }));
    const screen = machineParts.createScreen(layout.display, displayCanvas);
    const knob = kit.createKnob(layout.knob);
    group.add(shell, screen.group, knob, machineParts.createFaceplate(layout, keys), machineParts.createSpeaker(layout.speaker));
    return { group, texture: screen.texture, solids: [shell, screen.group.children[0], ...knob.children] };
  }

  /** Schacht, Lichtschein und Lampe bleiben im Deckel, die Kappe gehört zu den Ideen. */
  function placeKey(part, { x, z }, lid, caps) {
    part.root.position.set(x, 0, z);
    part.cap.position.set(x, 0, z);
    lid.add(part.root);
    caps.add(part.cap);
    return Studio.createMachineKey(part);
  }

  /* ---------- Platine ---------- */

  function drawBoard(pen, chips, width, depth) {
    pen.strokeStyle = 'rgb(43 26 38 / 45%)';
    pen.lineWidth = 0.05;
    chips.forEach(({ x, z, depth: size }, index) => {
      const bus = -depth / 2 + 0.1 + (index % 4) * 0.05;
      pen.beginPath();
      pen.moveTo(x, z - size / 2);
      pen.lineTo(x, bus);
      pen.lineTo(width / 2 - 0.2, bus);
      pen.stroke();
    });
  }

  /** Name längs, bei schmalen Chips hochkant. */
  function drawChipLabel(pen, { name, lines, kind, x, z, width, depth }) {
    pen.save();
    pen.translate(x, z);
    pen.fillStyle = codeMap.kinds[kind].color;
    pen.fillRect(-width / 2 + 0.07, -depth / 2 + 0.07, width - 0.14, 0.12);
    pen.fillStyle = COLORS.ink;
    const isNarrow = width < 1.5;
    if (isNarrow) pen.rotate(-Math.PI / 2);
    const room = (isNarrow ? depth : width) - 0.36;
    const size = Math.min(0.36, (isNarrow ? width : depth) * 0.62);
    printText(pen, name, 0, isNarrow ? size * 0.36 : 0.12, size, { align: 'center', maxWidth: room, weight: 700 });
    if (!isNarrow) printText(pen, `${lines} Zeilen`, 0, 0.5, 0.24, { align: 'center', maxWidth: room });
    pen.restore();
  }

  function createBoard(width, depth) {
    const group = new THREE.Group();
    const chips = codeMap.placeChips(width - 0.7, depth - 0.9).map((chip) => ({ ...chip, z: chip.z + 0.12 }));
    const base = createSolid(roundedBox(width, 0.1, depth, 0.25, 0.03), createMaterial('#8fcbb0', { roughness: 0.6 }));
    const traces = createPrint(width, depth, (pen) => drawBoard(pen, chips, width, depth));
    traces.position.y = 0.002;
    const black = createMaterial('#1d1219', { roughness: 0.55, clearcoat: 0.2 });
    const solids = chips.map((chip) => createSolid(roundedBox(chip.width, 0.09, chip.depth, 0.05, 0.02), black, { x: chip.x, y: 0.09, z: chip.z }));
    const labels = createPrint(width, depth, (pen) => chips.forEach((chip) => drawChipLabel(pen, chip)));
    labels.position.y = 0.094;
    group.add(base, traces, ...solids, labels);
    return { group, solids: [base, ...solids] };
  }

  /* ---------- Batterie ---------- */

  function createBattery() {
    const { width, depth, height } = BATTERY;
    const group = new THREE.Group();
    const cell = createSolid(roundedBox(width, height, depth, 0.35, 0.1), createMaterial('#f3bd2e'));
    const cap = createSolid(roundedBox(1.1, height + 0.02, depth + 0.02, 0.35, 0.1), createMaterial(COLORS.darkInk), { x: width / 2 - 0.5, y: 0.01 });
    const metal = createMaterial('#d8d2c6', { roughness: 0.25, metalness: 0.85 });
    const poles = [-0.8, 0.8].map((z) => createSolid(roundedBox(0.5, 0.2, 0.5, 0.08, 0.03), metal, { x: width / 2 + 0.25, y: -0.12, z }));
    const print = createPrint(width, depth, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      printText(pen, 'Vision', -width / 2 + 0.4, 0.3, 1.5, { weight: 900, maxWidth: width - 2 });
      printText(pen, 'Idee, Anspruch, Richtung', -width / 2 + 0.44, 1.05, 0.36, { maxWidth: width - 2 });
      pen.fillStyle = COLORS.ink;
      printText(pen, '+', width / 2 - 0.5, -0.55, 0.9, { weight: 800, align: 'center' });
      printText(pen, '−', width / 2 - 0.5, 1.1, 0.9, { weight: 800, align: 'center' });
    });
    print.position.y = 0.014;
    group.add(cell, cap, ...poles, print);
    return { group, solids: [cell, cap, ...poles] };
  }

  /* ---------- Bodenplatte ---------- */

  function outline(width, depth, radius) {
    const shape = new THREE.Shape();
    const [x, y] = [width / 2, depth / 2];
    shape.moveTo(-x + radius, -y).lineTo(x - radius, -y).absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0);
    shape.lineTo(x, y - radius).absarc(x - radius, y - radius, radius, 0, Math.PI / 2);
    shape.lineTo(-x + radius, y).absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI);
    shape.lineTo(-x, -y + radius).absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5);
    return shape;
  }

  /** Offene Wanne. Ihre Oberkante liegt bei y = 0. */
  function createTray(layout) {
    const { width, depth } = layout;
    const { height, wall, floor } = TRAY;
    const group = new THREE.Group();
    const rim = outline(width, depth, 0.6);
    rim.holes.push(outline(width - 2 * wall, depth - 2 * wall, 0.35));
    const walls = createSolid(
      new THREE.ExtrudeGeometry(rim, { depth: height, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2).translate(0, -height, 0),
      createMaterial(COLORS.body, { roughness: 0.5 }),
    );
    const bottom = createSolid(roundedBox(width - 0.2, floor, depth - 0.2, 0.5, 0.03), createMaterial('#5a3a4e', { roughness: 0.8, clearcoat: 0 }), { y: -height + floor });
    const print = createPrint(width - 1, depth - 1, (pen) => {
      pen.fillStyle = COLORS.ink;
      layerPrints.rules.forEach((rule, index) => {
        const line = -depth / 2 + 1.85 + index * 1.5;
        printText(pen, String(index + 1), -width / 2 + 1.1, line, 1.15, { weight: 900 });
        printText(pen, rule, -width / 2 + 2.4, line - 0.06, 0.82, { weight: 750, maxWidth: width - 4.2 });
      });
    });
    print.position.y = -height + floor + 0.004;
    const underside = machineParts.createUnderside({ width, depth, height: height - 0.3 });
    const back = createPrint(width - 1.4, 0.7, (pen) => {
      pen.fillStyle = COLORS.ink;
      printText(pen, 'Aufschrauben erlaubt', 0, 0.16, 0.5, { align: 'center', weight: 800 });
    });
    orientPrint(back, RIGHT.clone().negate(), new THREE.Vector3(0, 0, -1), UP.clone().negate());
    back.position.set(0, -height / 2, -depth / 2 - 0.004);
    group.add(walls, bottom, print, underside, back);
    return { group, solids: [walls, bottom] };
  }

  /* ---------- Prüfzettel ---------- */

  function createPaper() {
    const { width, depth } = PAPER;
    const group = new THREE.Group();
    const sheet = createSolid(new THREE.BoxGeometry(width, 0.03, depth), createMaterial('#fbf2dc', { roughness: 0.95, clearcoat: 0 }), { y: -0.015 });
    const print = createPrint(width, depth, (pen) => {
      const left = -width / 2 + 0.6;
      layerPrints.checks.forEach(({ text, isDone }, index) => {
        const line = -depth / 2 + 1.5 + index * 1.34;
        pen.strokeStyle = COLORS.darkInk;
        pen.lineWidth = 0.09;
        pen.strokeRect(left, line - 0.72, 0.8, 0.8);
        if (isDone) {
          pen.strokeStyle = '#d9501c';
          pen.lineWidth = 0.2;
          pen.beginPath();
          pen.moveTo(left + 0.16, line - 0.34);
          pen.lineTo(left + 0.38, line - 0.08);
          pen.lineTo(left + 0.92, line - 0.86);
          pen.stroke();
        }
        pen.fillStyle = COLORS.darkInk;
        printText(pen, text, left + 1.3, line, 0.84, { weight: 700, maxWidth: width - 2.6 });
      });
    });
    print.position.y = 0.004;
    const reverse = createPrint(width, depth, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      printText(pen, 'Auch hier', 0, -0.5, 1.5, { align: 'center', weight: 850 });
      printText(pen, 'wurde nachgesehen.', 0, 1.1, 1.1, { align: 'center', weight: 750, maxWidth: width - 1.6 });
    });
    orientPrint(reverse, RIGHT, UP.clone().negate(), new THREE.Vector3(0, 0, -1));
    reverse.position.y = -0.034;
    group.add(sheet, print, reverse);
    return { group, solids: [sheet] };
  }

  Studio.explodedParts = { REST, BATTERY, createLid, placeKey, createBoard, createBattery, createTray, createPaper };
})();
