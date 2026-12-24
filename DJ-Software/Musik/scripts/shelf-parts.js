/* Bauteile des Plattenregals: Kasten, Plattenhüllen mit Gesicht, Tasten, Liste und Lichtbalken der Analyse. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, roundedBox, createMaterial, createSolid, canvasTexture, createKey, printText, createBackPrint, createNameplate } = Studio.kit;
  const { block, box, rod, createEyes, label } = Studio.shapes;

  const FLOOR = -1.7;
  const COLUMNS = 6;
  const SHELF = { width: 14.8, x: -2.05 };
  const SLEEVE = { size: 2.1, thickness: 0.14, pitch: 2.36, lean: -0.24 };
  const ROWS = [{ y: 0.72, z: -2.4 }, { y: -0.6, z: -0.1 }]; // hinten, vorn
  const KEY = { size: 1, z: 1.75 };
  const TRAY = { x: 7.75, z: 1.2, width: 4, size: 1.02, pitch: 0.92 };
  const PIXELS = 340; // Kantenlänge der gezeichneten Hülle

  const WOOD = '#8d4f36';
  const WOOD_DARK = '#6e3b2b';

  const slotPosition = (index) => ({
    x: SHELF.x + ((index % COLUMNS) - (COLUMNS - 1) / 2) * SLEEVE.pitch,
    ...ROWS[Math.floor(index / COLUMNS)],
  });
  const trayPosition = (index) => ({ x: TRAY.x + (index - 1.5) * TRAY.pitch, y: -0.95, z: TRAY.z });

  function createShelf() {
    const wood = createMaterial(WOOD, { roughness: 0.7, clearcoat: 0.15 });
    const dark = createMaterial(WOOD_DARK, { roughness: 0.75, clearcoat: 0.1 });
    const { x, width } = SHELF;
    const bodies = [
      block(width, 2.42, 2.2, wood, { x, y: 0.72, z: -2.4 }),
      block(width, 1.1, 3.9, wood, { x, y: -0.6, z: 0.7 }),
      // Leisten, damit die Hüllen nicht herunterrutschen.
      block(width - 0.3, 0.24, 0.16, dark, { x, y: 0.92, z: -1.86 }, 0.05),
      block(width - 0.3, 0.24, 0.16, dark, { x, y: -0.4, z: 0.46 }, 0.05),
      block(TRAY.width, 0.6, 1.9, wood, { x: TRAY.x, y: -1.1, z: TRAY.z }),
      block(TRAY.width, 0.9, 0.18, dark, { x: TRAY.x, y: -0.8, z: TRAY.z + 0.95 }, 0.06),
    ];
    const listName = label(TRAY.width - 0.5, 0.5, 'Warmwerden', COLORS.ink, { x: TRAY.x, y: -1.22, z: TRAY.z + 1.05 });
    const back = createBackPrint(width, -3.5, 'Die Kiste', 'Erst ordnen, dann auflegen', COLORS.ink);
    back.position.x = x;
    const nameplate = createNameplate(8, 'Die Kiste', ['Zwölf Songs, zweitaktig, im Browser berechnet', 'Tempo und Tonart auf dem Zettel']);
    nameplate.position.set(x, FLOOR - 0.004, -0.4);
    return { bodies, prints: [listName, back, nameplate] };
  }

  /* ---------- Plattenhüllen ---------- */

  /** Muster auf der Hülle, jedes ein paar Striche im Quadrat von 0 bis 1. */
  const PATTERNS = [
    (pen) => { for (let i = 0; i < 5; i++) { pen.beginPath(); pen.arc(0.5, 0.36, 0.08 + i * 0.1, 0, Math.PI * 2); pen.lineWidth = 0.035; pen.stroke(); } },
    (pen) => { for (let i = -1; i < 9; i++) pen.fillRect(i * 0.14, 0, 0.07, 1); },
    (pen) => { for (let i = 0; i < 6; i++) pen.fillRect(0.1 + i * 0.07, 0.62 - i * 0.1, 0.9, 0.05); },
    (pen) => { for (let i = 0; i < 30; i++) { pen.beginPath(); pen.arc(0.1 + (i % 6) * 0.16, 0.08 + Math.floor(i / 6) * 0.15, 0.045, 0, Math.PI * 2); pen.fill(); } },
    (pen) => { for (let i = 0; i < 12; i += 2) { pen.beginPath(); pen.moveTo(0.5, 0.36); pen.arc(0.5, 0.36, 1, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6); pen.fill(); } },
    (pen) => { for (let i = 0; i < 5; i++) { pen.beginPath(); pen.moveTo(0, 0.1 + i * 0.14); for (let x = 0; x <= 8; x++) pen.lineTo(x / 8, 0.1 + i * 0.14 + (x % 2) * 0.09); pen.lineWidth = 0.03; pen.stroke(); } },
  ];

  /** Zeichnet Titel und Zettel. Ohne Analyse stehen dort Fragezeichen. */
  function drawCover(pen, song, index, info) {
    pen.setTransform(PIXELS, 0, 0, PIXELS, 0, 0);
    pen.fillStyle = song.color;
    pen.fillRect(0, 0, 1, 1);
    pen.save();
    pen.globalAlpha = 0.2;
    pen.fillStyle = pen.strokeStyle = index % 3 === 1 ? '#fff6e3' : COLORS.darkInk;
    PATTERNS[index % PATTERNS.length](pen);
    pen.restore();

    pen.fillStyle = COLORS.darkInk;
    pen.fillRect(0, 0.48, 1, 0.17);
    pen.fillStyle = COLORS.ink;
    printText(pen, song.title, 0.5, 0.605, 0.125, { align: 'center', maxWidth: 0.92, weight: 800 });

    pen.fillStyle = info ? '#fff6e3' : 'rgba(255, 246, 227, 0.5)';
    pen.fillRect(0.05, 0.69, 0.9, 0.26);
    pen.fillStyle = COLORS.darkInk;
    printText(pen, info ? String(Math.round(info.tempo)) : '?', 0.1, 0.9, 0.23, { maxWidth: 0.45, weight: 900 });
    printText(pen, info ? info.code : '?', 0.9, 0.89, 0.17, { align: 'right', maxWidth: 0.32, weight: 700 });
  }

  function createCover(song, index) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = PIXELS;
    const pen = canvas.getContext('2d');
    const texture = canvasTexture(canvas);
    let shown = null;

    /** @param {{ tempo: number, code: string } | null} info */
    function show(info) {
      const text = info ? `${info.tempo}/${info.code}` : '?';
      if (text === shown) return;
      shown = text;
      drawCover(pen, song, index, info);
      texture.needsUpdate = true;
    }

    show(null);
    return { texture, show };
  }

  /** Eine Hülle, die nach vorn schaut. Ihr Ursprung liegt an der Unterkante. */
  function createSleeve(song, texture, size) {
    const group = new THREE.Group();
    const card = createSolid(
      roundedBox(size, SLEEVE.thickness, size, 0.1, 0.03).rotateX(Math.PI / 2), createMaterial(song.color, { roughness: 0.6 }), { y: size / 2 });
    const art = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.96, size * 0.96), new THREE.MeshStandardMaterial({
      map: texture, roughness: 0.65, emissive: '#ffffff', emissiveMap: texture, emissiveIntensity: 0.42, // schaut nach vorn, bekommt also wenig Licht von oben
    }));
    art.position.set(0, size / 2, 0.006);
    art.receiveShadow = true;
    group.add(card, art);
    group.rotation.x = SLEEVE.lean;
    return { group, card, art };
  }

  function createFullSleeve(song, cover) {
    const { size, thickness } = SLEEVE;
    const sleeve = createSleeve(song, cover.texture, size);
    const eyes = createEyes(0.2, [[-0.3, size * 0.76, 0.05], [0.3, size * 0.76, 0.05]], [0, 0, 0.8]);
    const record = new THREE.Group();
    const vinyl = rod(size * 0.45, 0.05, createMaterial('#1c1118', { roughness: 0.25, clearcoat: 1 }), {});
    const sticker = rod(size * 0.16, 0.06, createMaterial(song.color), {});
    const mark = box(0.07, 0.065, size * 0.24, createMaterial(COLORS.ink), { z: size * 0.29 });
    record.add(vinyl, sticker, mark);
    const holder = new THREE.Group();
    holder.rotation.x = Math.PI / 2;
    holder.position.set(0, size / 2, -thickness - 0.05);
    holder.add(record);
    sleeve.group.add(holder, ...eyes);
    return { ...sleeve, eyes, record, holder };
  }

  /* ---------- Tasten ---------- */

  /** Tasten auf der vorderen Ablage: Name, Aufdruck, Platz, Farbe */
  const KEYS = [
    ['analyze', 'Analyse', -6.6, '#f3bd2e'], ['tap', 'Tap', -4.4, '#ee6a34'],
    ['half', '÷2', -2.2, '#8fbcd6'], ['double', '×2', -1, '#8fbcd6'],
    ['tempo', 'BPM', 1.2, '#a9d6bf'], ['key', 'Tonart', 2.4, '#a9d6bf'], ['title', 'Titel', 3.6, '#a9d6bf'],
    ['list', 'Liste', 6.4, '#efa3a6'],
  ];

  function createKeys() {
    return new Map(KEYS.map(([name, text, x, color]) => {
      const key = createKey({
        size: KEY.size, color, hasLamp: false,
        drawCap(pen) {
          pen.fillStyle = COLORS.darkInk;
          printText(pen, text, 0, 0.12, 0.38, { align: 'center', maxWidth: KEY.size * 0.86, weight: 850 });
        },
      });
      key.root.position.set(SHELF.x + x, -0.6, KEY.z);
      return [name, Object.assign(key, { press: 0, isOn: false })];
    }));
  }

  /** Lichtbalken, der bei der Analyse über das Regal fährt. */
  function createScanner() {
    const light = new THREE.MeshBasicMaterial({ color: '#fff6e3', transparent: true, opacity: 0.85, toneMapped: false });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.6, 0.1), light);
    bar.rotation.x = -0.72;
    bar.position.set(0, 1.35, -0.7);
    bar.visible = false;
    return bar;
  }

  Studio.shelfParts = {
    FLOOR, COLUMNS, SHELF, SLEEVE, TRAY, slotPosition, trayPosition,
    createShelf, createCover, createSleeve, createFullSleeve, createKeys, createScanner,
  };
})();
