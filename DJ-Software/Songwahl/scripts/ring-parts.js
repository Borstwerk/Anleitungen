/* Bauteile der Tanzfläche: Sockel, 24 Felder, Podest, Gäste mit Schild, Herz und Blitz. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { ringMap } = Studio;
  const { COLORS, createMaterial, createSolid, createPrint, printText, orientPrint, createNameplate } = Studio.kit;
  const { RIGHT, FRONT, DOWN, plate, polygon, box } = Studio.shapes;

  const FLOOR = -1.7;
  const TOP = -0.95; // Oberseite der Felder
  const BASE = 7.45;
  const TILE = 0.16;
  const STAGE = 0.32; // so hoch ist das Podest in der Mitte
  const GUEST = { size: 0.86, sign: { width: 2.1, height: 0.52, tall: 1.02, lean: -0.6 } };
  const HATS = ['cap', null, 'bobble', null];
  const PLAIN = '#5b4152'; // Felder, solange die Uhr noch nicht erklärt ist

  const wheel = (radius, height, surface, y) => createSolid(new THREE.CylinderGeometry(radius, radius, height, 128), surface, { y });

  function createBase() {
    const wood = createMaterial('#3a2233', { roughness: 0.6 });
    const rim = createMaterial('#f0e2c4', { roughness: 0.5 });
    const height = TOP - TILE - FLOOR;
    const nameplate = createNameplate(9, 'Wer mag wen?', ['Vierundzwanzig Tonarten, zwölf Songs', 'Gleiche Zahl oder ein Schritt daneben']);
    nameplate.position.y = FLOOR - 0.004;
    return [
      wheel(BASE, height, wood, FLOOR + height / 2),
      wheel(BASE + 0.12, 0.14, rim, FLOOR + 0.3),
      wheel(ringMap.CENTER, TILE + STAGE, createMaterial('#f0e2c4', { roughness: 0.35, clearcoat: 0.8 }), TOP + (STAGE - TILE) / 2),
      wheel(ringMap.CENTER - 0.28, 0.02, createMaterial('#e9ab22', { roughness: 0.35, clearcoat: 0.8 }), TOP + STAGE + 0.004),
      nameplate,
    ];
  }

  /** Winkel der Uhr in Winkel einer Shape: Die Uhr beginnt oben und läuft rechtsherum. */
  const toShape = (angle) => Math.PI / 2 - angle;

  function createTile(code) {
    const sector = ringMap.sectorOf(code);
    const shape = new THREE.Shape();
    shape.absarc(0, 0, sector.outer, toShape(sector.outerFrom), toShape(sector.outerTo), true);
    shape.absarc(0, 0, sector.inner, toShape(sector.innerTo), toShape(sector.innerFrom), false);
    const material = createMaterial(PLAIN, { roughness: 0.5 });
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: TILE - 0.04, bevelSize: 0.03, bevelThickness: 0.02, bevelOffset: -0.03, bevelSegments: 2, curveSegments: 18 });
    const tile = createSolid(geometry.rotateX(-Math.PI / 2), material, { y: TOP - TILE + 0.02 });
    const print = createPrint(1.3, 0.8, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      printText(pen, code, 0, 0.24, 0.72, { align: 'center', weight: 900 });
    });
    const { x, z } = ringMap.placeOf(code);
    print.position.set(x, TOP + 0.006, z + 0.62);
    print.material.opacity = 0;
    return { code, tile, material, print, color: new THREE.Color(ringMap.colorOf(code)), plain: new THREE.Color(PLAIN), tint: 0, ink: 0, glow: 0 };
  }

  /** Schild mit dem Titel, darunter auf Wunsch Tonart und Tempo. */
  function createSign(title, details) {
    const { width, height, tall } = GUEST.sign;
    const depth = details ? tall : height;
    const print = createPrint(width, depth, (pen) => {
      pen.fillStyle = '#fff6e3';
      pen.fillRect(-width / 2, -depth / 2, width, depth);
      pen.fillStyle = COLORS.darkInk;
      printText(pen, title, 0, -depth / 2 + 0.38, 0.36, { align: 'center', maxWidth: width * 0.9, weight: 800 });
      if (details) printText(pen, details, 0, 0.36, 0.44, { align: 'center', maxWidth: width * 0.9, weight: 900 });
    });
    const { map } = print.material;
    Object.assign(print.material, { emissive: new THREE.Color('#ffffff'), emissiveMap: map, emissiveIntensity: 0.5 }); // schaut nach vorn, bekommt also wenig Licht
    orientPrint(print, RIGHT, FRONT, DOWN);
    print.position.z = 0.034;
    const sign = new THREE.Group();
    sign.add(print, box(width + 0.08, depth + 0.08, 0.06, createMaterial(COLORS.darkInk), {}));
    return sign;
  }

  /** Ein Song als Gast: Figur aus der Tanzfläche, Schild vor den Füßen und ein unsichtbarer Körper zum Antippen. */
  function createSongGuest(song, index) {
    const floor = Studio.createDanceFloor({ places: [[0, 0, 0, GUEST.size, song.color, HATS[index % HATS.length]]], arrival: [0], hasSteps: false });
    const [figure] = floor.figures;
    const signs = { title: createSign(song.title), code: createSign(song.title, song.code), tempo: createSign(song.title, `${song.code}  ${song.tempo}`) };
    const holder = new THREE.Group();
    holder.position.set(0, 0.5, 1);
    holder.rotation.x = GUEST.sign.lean;
    holder.add(...Object.values(signs));
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.5, 12));
    body.position.y = 1.2;
    body.visible = false; // Der Raycaster findet ihn trotzdem.
    body.userData = { action: 'guest', gesture: 'tap', name: song.name };
    figure.add(holder, body);
    return { floor, figure, signs, body };
  }

  /* ---------- Zeichen über dem Paar ---------- */

  function createHeart() {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.6);
    shape.bezierCurveTo(-0.95, 0.02, -0.72, 0.72, -0.28, 0.66);
    shape.bezierCurveTo(-0.1, 0.64, 0, 0.5, 0, 0.36);
    shape.bezierCurveTo(0, 0.5, 0.1, 0.64, 0.28, 0.66);
    shape.bezierCurveTo(0.72, 0.72, 0.95, 0.02, 0, -0.6);
    return plate(shape, 0.24, createMaterial('#e2574c', { roughness: 0.25, clearcoat: 1, emissive: '#e2574c', emissiveIntensity: 0.35 }));
  }

  function createBolt() {
    const shape = polygon([0.16, 0.78], [-0.42, -0.08], [-0.06, -0.08], [-0.2, -0.78], [0.42, 0.16], [0.04, 0.16], [0.36, 0.78]);
    return plate(shape, 0.24, createMaterial('#2b1a26', { roughness: 0.25, clearcoat: 1, emissive: '#2b1a26', emissiveIntensity: 0.4 }));
  }

  Studio.ringParts = { FLOOR, TOP, STAGE, BASE, GUEST, createBase, createTile, createSongGuest, createHeart, createBolt };
})();
