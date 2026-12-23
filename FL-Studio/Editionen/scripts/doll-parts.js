/* Bauteile einer Puppe: bemalte Schale aus zwei Hälften, innen Holz, dazu Augen und Mund. Vorn ist +z. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { canvasTexture, createMaterial, createSolid, createPrint, printText, orientPrint, COLORS } = Studio.kit;
  const { egg, createEyes, wire } = Studio.shapes;
  const { OUTLINE, LOOKS, SKIN, CHEEK, INK, ICONS } = Studio.dollShape;
  const { DOLL } = Studio.nesting;

  const FULL_TURN = Math.PI * 2;
  const SEGMENTS = 72;
  const TEXTURE = { width: 4096, height: 2048 };
  const PIXELS_PER_HEIGHT = TEXTURE.height / DOLL.height;
  const FACE_Y = 3.3;

  /** Glatter Umriss mit vielen Punkten, einmal für alle Puppen. */
  const smoothOutline = new THREE.SplineCurve(OUTLINE.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(90)
    .map((point) => new THREE.Vector2(Math.max(0, point.x), point.y));

  function radiusAt(y) {
    const next = smoothOutline.findIndex((point) => point.y >= y);
    if (next < 1) return smoothOutline[0].x;
    const [a, b] = [smoothOutline[next - 1], smoothOutline[next]];
    return a.x + ((y - a.y) / (b.y - a.y || 1)) * (b.x - a.x);
  }

  /* ---------- Bemalung ---------- */

  /**
   * Zeichnet auf die abgewickelte Schale. Ein Schritt nach rechts ist an jeder Höhe gleich lang wie einer nach unten,
   * obwohl die Puppe unten dicker ist als oben.
   * @param {number} angle 0 ist vorn, in Radiant nach rechts
   */
  function paintAt(pen, angle, y, draw, size = 1) {
    pen.save();
    pen.translate((0.5 + angle / FULL_TURN) * TEXTURE.width, TEXTURE.height - y * PIXELS_PER_HEIGHT);
    pen.scale((TEXTURE.width / (FULL_TURN * Math.max(radiusAt(y), 0.2))) * size, PIXELS_PER_HEIGHT * size);
    draw(pen);
    pen.restore();
  }

  function paintBand(pen, from, to, color) {
    pen.fillStyle = color;
    pen.fillRect(0, TEXTURE.height - to * PIXELS_PER_HEIGHT, TEXTURE.width, (to - from) * PIXELS_PER_HEIGHT);
  }

  function oval(pen, x, y, radiusX, radiusY, color, turn = 0) {
    pen.fillStyle = color;
    pen.beginPath();
    pen.ellipse(x, y, radiusX, radiusY, turn, 0, FULL_TURN);
    pen.fill();
  }

  function paintFlower(pen, { petal, leaf }, heart = '#f7ecd4') {
    oval(pen, -0.2, 0.2, 0.17, 0.07, leaf, 0.7);
    oval(pen, 0.2, 0.2, 0.17, 0.07, leaf, -0.7);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * FULL_TURN;
      oval(pen, Math.cos(angle) * 0.12, Math.sin(angle) * 0.12, 0.09, 0.075, petal, angle);
    }
    oval(pen, 0, 0, 0.065, 0.065, heart);
  }

  function paintFace(pen, look) {
    oval(pen, 0, -0.02, 0.72, 0.71, look.petal); // Saum des Tuchs
    oval(pen, 0, 0, 0.64, 0.64, look.hair);
    pen.save();
    pen.beginPath();
    pen.ellipse(0, 0.03, 0.6, 0.6, 0, 0, FULL_TURN);
    pen.clip();
    oval(pen, 0, 0.12, 0.58, 0.55, SKIN);
    oval(pen, -0.36, -0.42, 0.42, 0.27, look.hair, -0.5); // Scheitel
    oval(pen, 0.36, -0.42, 0.42, 0.27, look.hair, 0.5);
    pen.restore();
    oval(pen, -0.36, 0.22, 0.12, 0.1, CHEEK);
    oval(pen, 0.36, 0.22, 0.12, 0.1, CHEEK);
    pen.strokeStyle = look.hair;
    pen.lineWidth = 0.04;
    pen.lineCap = 'round';
    [-1, 1].forEach((side) => {
      pen.beginPath();
      pen.ellipse(side * 0.23, -0.05, 0.13, 0.1, 0, Math.PI * 1.2, Math.PI * 1.8);
      pen.stroke();
    });
  }

  /** @param {{ id: string, name: string }} edition @param {string} backText Spruch auf dem Rücken */
  function paintShell({ id, name }, backText) {
    const look = LOOKS[id];
    const canvas = document.createElement('canvas');
    Object.assign(canvas, TEXTURE);
    const pen = canvas.getContext('2d');

    paintBand(pen, 0, DOLL.height, look.scarf);
    paintBand(pen, 0, 2.62, look.dress);
    paintBand(pen, 0, 0.34, INK);
    paintBand(pen, 0.34, 0.42, look.petal);
    paintBand(pen, 2.54, 2.7, look.petal);
    for (let i = 0; i < 40; i++) paintAt(pen, ((i + 0.5) / 40 - 0.5) * FULL_TURN, 2.62, () => oval(pen, 0, 0, 0.045, 0.045, INK));

    [1.15, 1.95].forEach((y, row) => {
      for (let i = 0; i < 6; i++) {
        const angle = ((i + row / 2 + 0.25) / 6 - 0.5) * FULL_TURN;
        if (Math.abs(angle) > 0.95 && Math.abs(angle) < Math.PI - 0.85) paintAt(pen, angle, y, () => paintFlower(pen, look), 1.35);
      }
    });
    for (let i = 0; i < 9; i++) {
      const angle = ((i + 0.5) / 9 - 0.5) * FULL_TURN;
      if (Math.abs(angle) > 0.95) paintAt(pen, angle, 3.2 + (i % 2) * 0.42, () => paintFlower(pen, { petal: look.petal, leaf: look.dress }), 0.85);
    }

    paintAt(pen, 0, 1.42, () => {
      oval(pen, 0, 0, 0.93, 1, look.petal);
      oval(pen, 0, 0, 0.87, 0.94, look.apron);
      pen.save();
      pen.translate(0, -0.3);
      ICONS[look.icon](pen, look);
      pen.restore();
      pen.fillStyle = INK;
      printText(pen, name, 0, 0.55, 0.42, { align: 'center', maxWidth: 1.4, weight: 850 });
    });
    paintAt(pen, 0, FACE_Y, () => paintFace(pen, look));
    // Der Rücken liegt an der Naht der Abwicklung, deshalb zweimal, je zur Hälfte.
    [-Math.PI, Math.PI].forEach((angle) => paintAt(pen, angle, 1.42, () => {
      oval(pen, 0, 0, 0.8, 0.62, look.apron);
      pen.fillStyle = INK;
      backText.forEach((line, index) => printText(pen, line, 0, -0.06 + index * 0.36, index ? 0.34 : 0.24, { align: 'center', maxWidth: 1.25, weight: 800 }));
    }));

    const texture = canvasTexture(canvas, 16);
    texture.wrapS = THREE.RepeatWrapping;
    return texture;
  }

  /* ---------- Schale ---------- */

  /** Dreht einen Teil des Umrisses. Das Bild folgt der Höhe, damit es über beide Hälften durchläuft. */
  function turned(points, surface) {
    const geometry = new THREE.LatheGeometry(points, SEGMENTS, Math.PI, FULL_TURN);
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i++) uv.setY(i, position.getY(i) / DOLL.height);
    return createSolid(geometry, surface);
  }

  const cutPoint = () => new THREE.Vector2(radiusAt(DOLL.split), DOLL.split);

  /** Innenseite: derselbe Umriss, um die Wandstärke kleiner. */
  const innerPoints = (points) => points.map(({ x, y }) => new THREE.Vector2(Math.max(0, x - DOLL.wall), y));

  /** @returns {{ root, lid, eyes, lashes, mouth, shells, paint }} `lid` ist das Oberteil, `lashes` ersetzen im Schlaf die Augen, `shells` sind die anklickbaren Schalen */
  function createDoll(edition, backText, position) {
    const paint = createMaterial('#ffffff', { map: paintShell(edition, backText), roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.16 });
    const wood = createMaterial('#d9b27a', { roughness: 0.8, clearcoat: 0, side: THREE.DoubleSide });
    const lower = [new THREE.Vector2(0, 0), ...smoothOutline.filter(({ y }) => y < DOLL.split), cutPoint()];
    const upper = [cutPoint(), ...smoothOutline.filter(({ y }) => y > DOLL.split)];
    const lowerInside = [cutPoint(), ...innerPoints([...lower].reverse()).map(({ x, y }) => new THREE.Vector2(x, Math.max(y, DOLL.wall)))];
    const upperInside = [cutPoint(), ...innerPoints(upper).map(({ x, y }) => new THREE.Vector2(x, Math.min(y, DOLL.height - DOLL.wall)))];

    const lowerShell = turned(lower, paint);
    const upperShell = turned(upper, paint);
    const lid = new THREE.Group();
    const face = radiusAt(FACE_Y);
    const eyes = createEyes(0.115, [[-0.235, FACE_Y - 0.06, face - 0.07], [0.235, FACE_Y - 0.06, face - 0.07]]);
    const lashes = [-0.235, 0.235].map((x) => wire([-0.12, -0.04, 0.04, 0.12].map((side) => [x + side, FACE_Y - 0.03 - Math.cos(side * 11) * 0.045, face + 0.012 - Math.abs(x + side) * 0.13]),
      0.016, createMaterial(INK), { isSmooth: true }));
    const mouth = egg([0.13, 0.03, 0.06], createMaterial('#a3202c', { roughness: 0.35, clearcoat: 1 }), { x: 0, y: FACE_Y - 0.38, z: face - 0.03 });
    lid.add(upperShell, turned(upperInside, wood), ...eyes, ...lashes, mouth);

    const sole = createPrint(1.7, 1.7, (pen) => {
      pen.fillStyle = COLORS.ink;
      printText(pen, `${position} von 4`, 0, 0, 0.42, { align: 'center', weight: 850 });
      printText(pen, 'Nicht hohl. Na gut, doch.', 0, 0.36, 0.2, { align: 'center', maxWidth: 1.5 });
    });
    orientPrint(sole, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1));
    sole.position.y = -0.004;

    const root = new THREE.Group();
    root.add(lowerShell, turned(lowerInside, wood), sole, lid);
    return { root, lid, eyes, lashes, mouth, shells: [lowerShell, upperShell], paint };
  }

  Studio.dollParts = { createDoll };
})();
