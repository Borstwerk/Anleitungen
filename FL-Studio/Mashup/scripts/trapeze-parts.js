/* Bauteile der Zirkusnummer: Manege, Gestell mit 16 Lampen, zwei Trapeze mit Gebiss, Kugel und Scheinwerfer. Vorn ist +z. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, createMaterial, createSolid, createPrint, printText, orientPrint, canvasTexture, createNameplate, createPlayKey } = Studio.kit;
  const { FRONT, DOWN, RIGHT, block, ball, rod, wire, plate, polygon } = Studio.shapes;
  const { TIMES } = Studio.actRules;

  const PALETTE = { a: '#f0ac1c', b: '#2f9e78', red: '#cf3f2c', cream: '#f4e6c8', sand: '#d8a45a', dark: '#2b1a26', iron: '#2a2a33', brass: '#e9ab22' };
  const FLOOR = -0.75; // Oberkante der Manege
  const CURB = 0.9;
  const PLATFORM = { width: 2.7, depth: 2.1, height: 0.22 };
  const BALL = { radius: 0.62, chain: 0.42 };
  const PHRASE_GAP = 0.28; // Lücke nach je vier Lampen
  const ROPE_SPREAD = { x: 0.48, z: 0.46 }; // Anteil an der Plattform

  /** Alle Maße. Im Hochformat rücken die Trapeze zusammen und hängen an längeren Seilen. */
  function createLayout(isPortrait) {
    const layout = isPortrait
      ? { width: 10.6, depth: 5.6, halfSpan: 4.95, top: 9.9, rope: 6.9, pivot: 2.75, singer: 0.84, podiumZ: 1.75, dropX: 2.3, bulb: 0.19, board: { width: 5.6, height: 1.5 } }
      : { width: 15, depth: 6.6, halfSpan: 6.7, top: 8.3, rope: 5.5, pivot: 3.5, singer: 1, podiumZ: 2.1, dropX: 2.8, bulb: 0.25, board: { width: 4.7, height: 1.3 } };
    const reach = layout.pivot - (PLATFORM.width / 2) * layout.singer - 0.12; // so weit bis zur Mitte
    return { ...layout, isPortrait, swing: Math.asin(reach / layout.rope) };
  }

  /* ---------- Manege ---------- */

  function stripes(count, colors) {
    const canvas = document.createElement('canvas');
    canvas.width = count * 32;
    canvas.height = 8;
    const pen = canvas.getContext('2d');
    for (let index = 0; index < count; index++) {
      pen.fillStyle = colors[index % colors.length];
      pen.fillRect(index * 32, 0, 32, 8);
    }
    return canvasTexture(canvas);
  }

  function createRing({ width, depth }) {
    const oval = new THREE.Group();
    const radius = width / 2;
    const curb = createSolid(new THREE.CylinderGeometry(radius, radius, CURB, 96, 1, true),
      createMaterial('#ffffff', { map: stripes(44, [PALETTE.red, PALETTE.cream]) }), { y: FLOOR - CURB / 2 });
    const top = createSolid(new THREE.CylinderGeometry(radius, radius, 0.02, 96), createMaterial(PALETTE.red), { y: FLOOR - 0.011 });
    const bottom = createSolid(new THREE.CylinderGeometry(radius, radius, 0.02, 96), createMaterial(PALETTE.dark), { y: FLOOR - CURB });
    const sand = createSolid(new THREE.CylinderGeometry(radius * 0.93, radius * 0.93, 0.03, 96), createMaterial(PALETTE.sand, { roughness: 0.95, clearcoat: 0 }), { y: FLOOR });
    oval.add(curb, top, bottom, sand);
    oval.scale.z = depth / width;
    const nameplate = createNameplate(5.2, 'Trapez 15', ['2 Songs, 1 Kugel, 0 Netze', 'Wechsel nur auf der Eins']);
    nameplate.position.y = FLOOR - CURB - 0.016;
    return { root: oval, nameplate };
  }

  function createPodium({ podiumZ }) {
    const root = new THREE.Group();
    root.position.set(0, FLOOR, podiumZ);
    const box = block(2, 0.95, 1.2, createMaterial(PALETTE.dark), { y: 0.95 }, 0.16);
    const key = createPlayKey(1.5);
    key.root.rotation.x = THREE.MathUtils.degToRad(52);
    key.root.position.set(0, 1.12, 0.4);
    const wedge = createSolid(new THREE.CylinderGeometry(0.62, 0.62, 1.86, 40).rotateZ(Math.PI / 2), createMaterial(PALETTE.dark), { y: 0.78 });
    root.add(box, wedge, key.root);
    return { root, key, solids: [box, wedge] };
  }

  /* ---------- Gestell ---------- */

  function createFrame({ halfSpan, top, depth }) {
    const steel = createMaterial(PALETTE.cream);
    const footZ = depth / 2 - 0.75;
    const legs = [-1, 1].flatMap((side) => [-1, 1].map((face) => wire([[side * halfSpan, FLOOR, face * footZ], [side * halfSpan * 0.985, top, face * 0.34]], 0.13, steel)));
    const beams = [-0.34, 0.34].map((z) => {
      const beam = rod(0.12, halfSpan * 2, steel, { y: top, z });
      beam.rotation.z = Math.PI / 2;
      return beam;
    });
    const count = 14;
    const zigzag = wire(Array.from({ length: count + 1 }, (_, index) => [-halfSpan + (index / count) * halfSpan * 2, top, index % 2 ? 0.34 : -0.34]), 0.05, steel);
    const pennants = [['a', -1], ['b', 1]].flatMap(([song, side]) => [
      rod(0.05, 1.3, steel, { x: side * halfSpan * 0.985, y: top + 0.65 }),
      plate(polygon([0, 0], [side * 1.15, -0.3], [0, -0.62]), 0.08, createMaterial(PALETTE[song]), { x: side * halfSpan * 0.985, y: top + 1.26, z: 0.04 }),
    ]);
    return [...legs, ...beams, zigzag, ...pennants];
  }

  /** Leiste mit einer Lampe je Takt. Größere Lücken trennen die Phrasen. */
  function createLights({ halfSpan, top, bulb: radius }) {
    const root = new THREE.Group();
    root.position.set(0, top, 0.56);
    const gaps = TIMES.total / 4 - 1;
    const pitch = (halfSpan * 2 - 0.5 - gaps * PHRASE_GAP) / TIMES.total;
    const backing = createMaterial(PALETTE.dark);
    const bulbs = Array.from({ length: TIMES.total }, (_, bar) => {
      const x = -halfSpan + 0.25 + (bar + 0.5) * pitch + Math.floor(bar / 4) * PHRASE_GAP;
      const isEdge = bar < TIMES.start || bar >= TIMES.start + TIMES.length;
      const color = isEdge ? PALETTE[bar < TIMES.start ? 'a' : 'b'] : PALETTE.cream;
      const socket = block(pitch + 0.01, 0.78, 0.2, backing, { x, y: 0.39 }, 0.06);
      const material = createMaterial(color, { emissive: color, emissiveIntensity: 0, roughness: 0.25 });
      const lamp = ball(radius, material, { x, z: 0.16 });
      root.add(socket, lamp);
      return { material, targets: [socket, lamp] };
    });
    return { root, bulbs };
  }

  /** Tafel, die mit einem Handgriff neu beschrieben wird. */
  function createBoard({ board, top, isPortrait }) {
    const root = new THREE.Group();
    root.position.set(0, top - (isPortrait ? 1.7 : 1.45), -0.75);
    const back = block(board.width, board.height, 0.2, createMaterial(PALETTE.dark), { y: board.height / 2, z: -0.12 }, 0.16);
    const hangers = [-1, 1].map((side) => rod(0.04, 1.4, createMaterial(PALETTE.cream), { x: side * board.width * 0.4, y: board.height / 2 + 0.6, z: -0.12 }));
    let front = null;
    const reverse = createPrint(board.width - 0.3, board.height - 0.16, (pen) => {
      pen.fillStyle = PALETTE.cream;
      printText(pen, 'MASHUP', 0, 0.1, 0.72, { align: 'center', weight: 900 });
      printText(pen, 'Nur einer trägt die Kugel', 0, 0.48, 0.28, { align: 'center', maxWidth: board.width - 0.6 });
    });
    orientPrint(reverse, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), DOWN);
    reverse.position.z = -0.23;
    root.add(back, reverse, ...hangers);

    function write(title, detail) {
      if (front) {
        root.remove(front);
        front.geometry.dispose();
        front.material.map.dispose();
        front.material.dispose();
      }
      front = createPrint(board.width - 0.3, board.height - 0.16, (pen) => {
        const maxWidth = board.width - 0.6;
        pen.fillStyle = '#ffc24b';
        printText(pen, title, 0, 0.1, 0.66, { align: 'center', weight: 850, maxWidth });
        pen.fillStyle = PALETTE.cream;
        printText(pen, detail, 0, 0.48, 0.29, { align: 'center', maxWidth });
      });
      orientPrint(front, RIGHT, FRONT, DOWN);
      front.position.z = -0.012;
      root.add(front);
    }
    return { root, targets: [back], write };
  }

  /* ---------- Artisten ---------- */

  /** A trägt Zylinder, B Partyhut. */
  function createHat(song) {
    const hat = new THREE.Group();
    const paint = createMaterial(PALETTE[song]);
    if (song === 'a') {
      const felt = createMaterial(PALETTE.dark);
      hat.add(rod(0.68, 0.07, felt, { y: 0.03 }), rod(0.42, 0.78, felt, { y: 0.42 }), rod(0.435, 0.2, paint, { y: 0.18 }));
    } else {
      hat.add(createSolid(new THREE.ConeGeometry(0.5, 1.15, 40), paint, { y: 0.57 }), ball(0.16, createMaterial(PALETTE.cream), { y: 1.16 }));
    }
    hat.rotation.z = 0.16;
    return hat;
  }

  /**
   * Trapez samt Sänger. `swing` pendelt um die Aufhängung, lokal zeigt +x zur Mitte.
   * `cargo` sitzt am unteren Ende der Seile, damit die Seile länger und kürzer werden können.
   */
  function createTrapeze(song, { pivot, top, rope, singer: size }) {
    const root = new THREE.Group();
    root.position.set(song === 'a' ? -pivot : pivot, top - 0.1, 0);
    root.rotation.y = song === 'a' ? 0 : Math.PI;
    const swing = new THREE.Group();
    const cord = createMaterial(PALETTE.cream, { roughness: 0.9 });
    const ropes = new THREE.Group();
    const corner = { x: PLATFORM.width * size * ROPE_SPREAD.x, z: PLATFORM.depth * size * ROPE_SPREAD.z };
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => ropes.add(wire([[x * 0.05, 0, z * 0.1], [x * corner.x, -rope, z * corner.z]], 0.045, cord)));
    const cargo = new THREE.Group();
    cargo.position.y = -rope;
    const paint = createMaterial(PALETTE[song]);
    const platform = block(PLATFORM.width * size, PLATFORM.height, PLATFORM.depth * size, paint, {}, 0.12);
    const dentures = Studio.createDentures();
    const hat = createHat(song);
    hat.position.set(-1.28, 0.8, 0).sub(dentures.upper.position);
    dentures.upper.add(hat);
    const singer = new THREE.Group();
    singer.add(dentures.group);
    singer.position.x = 0.62 * size;
    singer.scale.setScalar(size);
    cargo.add(platform, singer);
    swing.add(ropes, cargo);
    root.add(swing);

    const label = createPrint(PLATFORM.width * size, PLATFORM.height * 2.4, (pen) => {
      pen.fillStyle = PALETTE[song];
      pen.fillRect(-2, -1, 4, 2);
      pen.fillStyle = PALETTE.dark;
      printText(pen, `SONG ${song.toUpperCase()}`, 0, 0.14, 0.4, { align: 'center', weight: 850 });
    });
    const sign = new THREE.Group();
    const signBack = createSolid(new THREE.BoxGeometry(PLATFORM.width * size, PLATFORM.height * 2.4, 0.08), paint, { z: -0.045 });
    sign.add(orientPrint(label, RIGHT, FRONT, DOWN), signBack);
    // Das Schild hängt immer vorn, auch wenn sich das Trapez umdreht.
    sign.position.set(0, -PLATFORM.height * 1.2, (PLATFORM.depth * size / 2 + 0.05) * (song === 'a' ? 1 : -1));
    sign.rotation.y = song === 'a' ? 0 : Math.PI;
    cargo.add(sign);

    return { root, swing, ropes, cargo, singer, dentures, targets: [platform, signBack, ...dentures.touchable] };
  }

  /** Durchsichtige Doppelgänger von A für das Echo. */
  function createGhosts(trapeze, count) {
    return Array.from({ length: count }, () => {
      const root = trapeze.root.clone(true);
      const material = new THREE.MeshStandardMaterial({ color: PALETTE.a, transparent: true, opacity: 0, depthWrite: false, roughness: 0.6 });
      root.traverse((node) => {
        if (!node.isMesh) return;
        Object.assign(node, { material, castShadow: false, receiveShadow: false, userData: {} });
      });
      root.visible = false;
      return { root, material, swing: root.children[0] };
    });
  }

  /** Kugel an der Kette. Der Ursprung ist der Haken. */
  function createIronBall() {
    const root = new THREE.Group();
    const iron = createMaterial(PALETTE.iron, { metalness: 0.55, roughness: 0.35 });
    const chain = rod(0.06, BALL.chain, iron, { y: -BALL.chain / 2 });
    const body = createSolid(new THREE.SphereGeometry(BALL.radius, 48, 32), iron, { y: -BALL.chain - BALL.radius });
    const print = createPrint(1, 0.4, (pen) => {
      pen.fillStyle = PALETTE.cream;
      printText(pen, 'BASS', 0, 0.12, 0.34, { align: 'center', weight: 900 });
    });
    orientPrint(print, RIGHT, FRONT, DOWN);
    print.position.set(0, body.position.y, BALL.radius + 0.01);
    root.add(chain, body, print);
    return { root, chain };
  }

  /** Lichtkegel mit der Spitze am Ursprung, der entlang +z leuchtet. */
  function createSpot(length) {
    const geometry = new THREE.ConeGeometry(length * 0.27, length, 48, 1, true).translate(0, -length / 2, 0).rotateX(-Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0, depthWrite: false });
    return new THREE.Mesh(geometry, material);
  }

  Studio.trapezeParts = {
    PALETTE, FLOOR, CURB, PLATFORM, BALL, createLayout, createRing, createPodium, createFrame, createLights, createBoard, createTrapeze, createGhosts, createIronBall, createSpot,
  };
})();
