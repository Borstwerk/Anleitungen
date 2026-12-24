/* Baukasten für 3D-Geräte: Formen, Aufdrucke, Tasten und Drehknöpfe im gemeinsamen Stil. */
(() => {
  'use strict';

  const { THREE, Studio } = window;

  const COLORS = { body: '#3a2233', base: '#22131d', well: '#170c13', ink: '#f0e2c4', darkInk: '#2b1a26', play: '#f3bd2e' };
  const PRINT_RESOLUTION = 250; // Pixel pro Einheit

  function roundedShape(width, depth, radius) {
    const x = width / 2;
    const y = depth / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-x + radius, -y);
    shape.lineTo(x - radius, -y).absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0);
    shape.lineTo(x, y - radius).absarc(x - radius, y - radius, radius, 0, Math.PI / 2);
    shape.lineTo(-x + radius, y).absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI);
    shape.lineTo(-x, -y + radius).absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5);
    return shape;
  }

  /** Quader mit runden Ecken und Kanten. Die Oberseite liegt bei y = 0. */
  function roundedBox(width, height, depth, radius, bevel) {
    const geometry = new THREE.ExtrudeGeometry(
      roundedShape(width - 2 * bevel, depth - 2 * bevel, Math.max(radius - bevel, 0.01)),
      { depth: height - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 10 },
    );
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, -height + bevel, 0);
    return geometry;
  }

  /** Lackierter Kunststoff, der Stoff aller Geräte. */
  function createMaterial(color, options = {}) {
    return new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.35, ...options });
  }

  /** Fester Körper, der Schatten wirft und empfängt. */
  function createSolid(geometry, surface, { x = 0, y = 0, z = 0 } = {}) {
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function canvasTexture(canvas, anisotropy = 8) {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
  }

  /** Durchsichtige Fläche mit gezeichnetem Inhalt, wie ein Aufdruck. */
  function createPrint(width, depth, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * PRINT_RESOLUTION);
    canvas.height = Math.round(depth * PRINT_RESOLUTION);
    const pen = canvas.getContext('2d');
    pen.scale(PRINT_RESOLUTION, PRINT_RESOLUTION);
    pen.translate(width / 2, depth / 2);
    draw(pen);
    const material = new THREE.MeshStandardMaterial({
      map: canvasTexture(canvas), transparent: true, depthWrite: false, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), material);
    mesh.receiveShadow = true;
    return mesh;
  }

  /** Verkleinert die Schrift, bis der Text in die Breite passt. Maße in Geräteeinheiten. */
  function printText(pen, text, x, z, size, { maxWidth = Infinity, weight = 650, align = 'left' } = {}) {
    // Canvas rundet winzige Schriftgrade, deshalb groß setzen und verkleinert zeichnen.
    const scale = 100;
    pen.save();
    pen.translate(x, z);
    pen.scale(1 / scale, 1 / scale);
    pen.textAlign = align;
    pen.font = `${weight} ${size * scale}px Anybody, sans-serif`;
    const overflow = pen.measureText(text).width / (maxWidth * scale);
    if (overflow > 1) pen.font = `${weight} ${(size * scale) / overflow}px Anybody, sans-serif`;
    pen.fillText(text, 0, 0);
    pen.restore();
  }

  /** Richtet einen Aufdruck aus: wohin zeigen Leserichtung, Flächennormale und Textunterkante? */
  function orientPrint(mesh, right, normal, down) {
    mesh.setRotationFromMatrix(new THREE.Matrix4().makeBasis(right, normal, down));
    return mesh;
  }

  /** Schriftzug auf der Rückwand eines flachen Gehäuses: links der Name, rechts ein Spruch. */
  function createBackPrint(caseWidth, back, title, motto, ink = COLORS.darkInk) {
    const width = caseWidth - 1.4;
    const print = createPrint(width, 1, (pen) => {
      pen.fillStyle = ink;
      printText(pen, title, -width / 2, 0.3, 0.92, { weight: 850, maxWidth: width * 0.6 });
      printText(pen, motto, width / 2, 0.3, 0.4, { align: 'right', maxWidth: width * 0.36 });
    });
    orientPrint(print, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0));
    print.position.set(0, -0.6, back - 0.004);
    return print;
  }

  /** Typenschild für die Unterseite. `lines` stehen unter dem Titel. */
  function createNameplate(width, title, lines) {
    const depth = 1.7 + lines.length * 0.58;
    const margin = 0.35;
    const maxWidth = width - 2 * margin;
    const plate = createPrint(width, depth, (pen) => {
      pen.fillStyle = COLORS.ink;
      pen.fillRect(-width / 2, -depth / 2, width, depth);
      pen.fillStyle = COLORS.darkInk;
      const left = -width / 2 + margin;
      printText(pen, title, left, -depth / 2 + 1, 0.86, { weight: 850, maxWidth });
      lines.forEach((line, index) => printText(pen, line, left, -depth / 2 + 1.72 + index * 0.58, 0.38, { maxWidth }));
    });
    return orientPrint(plate, new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1));
  }

  function createGlow(size, color) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const pen = canvas.getContext('2d');
    const gradient = pen.createRadialGradient(64, 64, 22, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.45, 'rgba(255,255,255,0.32)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    pen.fillStyle = gradient;
    pen.fillRect(0, 0, 128, 128);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: canvasTexture(canvas), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
      }),
    );
    glow.position.y = 0.014;
    return glow;
  }

  /** Taste mit Schacht, Kappe, Aufdruck, Lichtschein und optional einer Lampe für „erledigt“. */
  function createKey({ size, color, hasLamp, drawCap }) {
    const root = new THREE.Group();
    const well = new THREE.Mesh(
      new THREE.ShapeGeometry(roundedShape(size + 0.16, size + 0.16, 0.26)).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: COLORS.well, roughness: 1 }),
    );
    well.position.y = 0.008;

    const material = new THREE.MeshPhysicalMaterial({
      color, emissive: color, emissiveIntensity: 0, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3,
    });
    const cap = new THREE.Mesh(roundedBox(size, 0.62, size, 0.22, 0.1), material);
    cap.castShadow = true;
    cap.receiveShadow = true;
    const print = createPrint(size, size, drawCap);
    print.position.y = 0.004;
    cap.add(print);

    const glow = createGlow(size * 2.1, color);
    root.add(well, glow, cap);

    let lamp = null;
    if (hasLamp) {
      lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: '#57333f', emissive: '#ffb52e', emissiveIntensity: 0, roughness: 0.3 }),
      );
      lamp.position.set(-size / 2 + 0.09, 0, size / 2 + 0.28);
      root.add(lamp);
    }
    return { root, cap, material, glow, lamp };
  }

  function createPlayKey(size) {
    const key = createKey({ size, color: COLORS.play, hasLamp: false, drawCap: () => {} });
    const material = new THREE.MeshStandardMaterial({ color: COLORS.darkInk, roughness: 0.7 });
    const triangle = new THREE.Shape([new THREE.Vector2(-0.24, -0.32), new THREE.Vector2(0.36, 0), new THREE.Vector2(-0.24, 0.32)]);
    const icons = [new THREE.ShapeGeometry(triangle), new THREE.PlaneGeometry(0.52, 0.52)]
      .map((geometry) => new THREE.Mesh(geometry.rotateX(-Math.PI / 2), material));
    icons.forEach((icon) => { icon.position.y = 0.012; key.cap.add(icon); });
    const [playIcon, stopIcon] = icons;
    key.showPlaying = (isPlaying) => {
      playIcon.visible = !isPlaying;
      stopIcon.visible = isPlaying;
    };
    key.showPlaying(false);
    return key;
  }

  function createKnob({ x, z, radius }) {
    const knob = new THREE.Group();
    const material = new THREE.MeshPhysicalMaterial({ color: COLORS.ink, roughness: 0.4, clearcoat: 0.4 });
    const ridges = 28;
    const outline = new THREE.Shape();
    for (let i = 0; i <= ridges * 4; i++) {
      const angle = (i / (ridges * 4)) * Math.PI * 2;
      const r = radius * (1 + 0.025 * Math.cos(angle * ridges));
      if (i) outline.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      else outline.moveTo(r, 0);
    }
    const geometry = new THREE.ExtrudeGeometry(outline, { depth: 0.55, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 });
    const grip = new THREE.Mesh(geometry.rotateX(-Math.PI / 2), material);
    grip.castShadow = true;
    const marker = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.02, radius * 0.62),
      new THREE.MeshStandardMaterial({ color: COLORS.darkInk }),
    );
    marker.position.set(0, 0.61, -radius * 0.55);
    knob.add(grip, marker);
    knob.position.set(x, 0.02, z);
    return knob;
  }

  /* ---------- Biegsames Band ---------- */

  const STRIP_VERTICES = 8; // je zwei für oben, unten, vorn und hinten

  /**
   * Flaches Band mit Dicke, das einer Mittellinie folgt. Für alles, was sich in jedem Bild neu biegt.
   * @returns {{ mesh, draw(centers: Float32Array), setGaps(isGap: (index: number) => boolean) }}
   *   `centers` enthält x und y je Punkt
   */
  function createStrip({ count, back, front, thickness, material }) {
    const positions = new Float32Array(count * STRIP_VERTICES * 3);
    const normals = new Float32Array(count * STRIP_VERTICES * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3).setUsage(THREE.DynamicDrawUsage));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    const half = thickness / 2;

    function write(vertex, x, y, z, normalX, normalY, normalZ) {
      const at = vertex * 3;
      positions[at] = x; positions[at + 1] = y; positions[at + 2] = z;
      normals[at] = normalX; normals[at + 1] = normalY; normals[at + 2] = normalZ;
    }

    function draw(centers) {
      for (let i = 0; i < count; i++) {
        const previous = Math.max(i - 1, 0);
        const next = Math.min(i + 1, count - 1);
        const alongX = centers[2 * next] - centers[2 * previous];
        const alongY = centers[2 * next + 1] - centers[2 * previous + 1];
        const size = Math.hypot(alongX, alongY) || 1;
        const upX = -alongY / size;
        const upY = alongX / size;
        const topX = centers[2 * i] + upX * half;
        const topY = centers[2 * i + 1] + upY * half;
        const lowX = centers[2 * i] - upX * half;
        const lowY = centers[2 * i + 1] - upY * half;
        const vertex = i * STRIP_VERTICES;
        write(vertex, topX, topY, back, upX, upY, 0);
        write(vertex + 1, topX, topY, front, upX, upY, 0);
        write(vertex + 2, lowX, lowY, back, -upX, -upY, 0);
        write(vertex + 3, lowX, lowY, front, -upX, -upY, 0);
        write(vertex + 4, topX, topY, front, 0, 0, 1);
        write(vertex + 5, lowX, lowY, front, 0, 0, 1);
        write(vertex + 6, topX, topY, back, 0, 0, -1);
        write(vertex + 7, lowX, lowY, back, 0, 0, -1);
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.normal.needsUpdate = true;
    }

    /** Lässt das Band dort weg, wo `isGap` für einen Punkt zutrifft. */
    function setGaps(isGap) {
      const faces = [[0, 1], [3, 2], [4, 5], [7, 6]];
      geometry.setIndex(Array.from({ length: count - 1 }, (_, i) => (isGap(i) || isGap(i + 1) ? [] : faces.flatMap(([a, b]) => {
        const here = i * STRIP_VERTICES;
        const next = here + STRIP_VERTICES;
        return [here + a, here + b, next + b, here + a, next + b, next + a];
      }))).flat());
    }

    setGaps(() => false);
    return { mesh, draw, setGaps };
  }

  Studio.kit = {
    COLORS, roundedBox, canvasTexture, createMaterial, createSolid, createPrint, printText, orientPrint, createBackPrint, createNameplate,
    createKey, createPlayKey, createKnob, createStrip,
  };
})();
