/* Bauteile der Riesentastatur und des unsichtbaren Stepptänzers: Tasten, Rampe, Schuhe, Stock und Melone. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, createNameplate, createBackPrint } = Studio.kit;
  const { block, ball, egg, rod, disc, wire } = Studio.shapes;
  const { layouts, COLUMNS, ROWS } = Studio.keyLayouts;

  const GAP = 0.1;
  const CASE = { width: COLUMNS + 0.9, depth: ROWS + 3, height: 0.95 };
  const KEYS_Z = 1.05; // Mitte des Tastenfelds
  const CAP = { height: 0.52, up: 0.5, down: 0.19 };
  const LEDGE = { depth: 2.2, z: -2.98, top: 0.5 };
  const BULBS = 10;
  const TONES = { key: '#f0e2c4', modifier: '#f0ac1c', dull: '#8b7181', press: '#ee6a34', good: '#4fc08f', bad: '#d8432f' };

  const keyPlace = ({ x, y, width, height }) => ({ x: x + width / 2 - COLUMNS / 2, z: y + height / 2 - ROWS / 2 + KEYS_Z });

  function createKeyCap(key) {
    const width = key.width - GAP;
    const depth = key.height - GAP;
    const material = createMaterial(TONES.key, { roughness: 0.4 });
    const cap = createSolid(roundedBox(width, CAP.height, depth, Math.min(0.16, depth / 3), 0.05), material, { ...keyPlace(key), y: CAP.up });
    if (key.label) {
      const size = Math.min(key.label.length === 1 ? 0.46 : 0.27, depth * 0.72);
      const print = createPrint(width, depth, (pen) => {
        pen.fillStyle = COLORS.darkInk;
        printText(pen, key.label, 0, depth > 0.6 ? 0.24 : size * 0.36, size, { align: 'center', maxWidth: width * 0.84, weight: 780 });
      });
      print.position.y = 0.004;
      cap.add(print);
    }
    Object.assign(cap.userData, { action: 'key', gesture: 'press', id: key.id });
    return { id: key.id, cap, material, base: new THREE.Color(key.isModifier ? TONES.modifier : TONES.key), shine: 0, down: 0 };
  }

  const createKeys = (system) => layouts[system].map(createKeyCap);

  function createCase() {
    const body = createMaterial(COLORS.body);
    const case_ = block(CASE.width, CASE.height, CASE.depth, body, {}, 0.5);
    const well = block(COLUMNS + 0.14, 0.05, ROWS + 0.14, createMaterial(COLORS.well, { roughness: 1, clearcoat: 0 }), { y: 0.02, z: KEYS_Z }, 0.2);
    const ledge = block(CASE.width - 0.7, LEDGE.top, LEDGE.depth, createMaterial('#cf3f2c', { roughness: 0.55 }), { y: LEDGE.top, z: LEDGE.z }, 0.3);
    const title = createPrint(CASE.width - 1.4, 1.5, (pen) => {
      pen.fillStyle = TONES.key;
      // In der Mitte steht der Tänzer.
      ['JEDER FUSS', 'EIN FINGER'].forEach((text, index) => printText(pen, text, index ? 4.5 : -4.5, 0.42, 1.25, { align: 'center', weight: 880, maxWidth: 4.9 }));
    });
    title.position.set(0, LEDGE.top + 0.004, LEDGE.z);
    const plate = createNameplate(9, 'STEPPTASTATUR', ['Höchstens drei Tasten auf einmal: zwei Füße, ein Stock', 'Nicht mit Straßenschuhen betreten']);
    plate.position.y = -CASE.height - 0.004;
    const back = createBackPrint(CASE.width, -CASE.depth / 2, 'SPICKZETTEL', 'Bitte nicht stolpern', COLORS.ink);
    back.scale.setScalar(0.72);
    back.position.y = -0.52;
    return { root: [case_, well, ledge, title, plate, back], solids: [case_, ledge] };
  }

  /** Zehn Rampenlichter vor dem Tänzer. Sie zeigen den Lernstand. */
  function createFootlights() {
    return Array.from({ length: BULBS }, (_, index) => {
      const material = new THREE.MeshStandardMaterial({ color: '#7c4c43', emissive: '#ffb52e', emissiveIntensity: 0, roughness: 0.3 });
      return { root: ball(0.13, material, { x: (index - (BULBS - 1) / 2) * 1.5, y: LEDGE.top + 0.02, z: LEDGE.z + LEDGE.depth / 2 - 0.2 }), material, glow: 0 };
    });
  }

  /* ---------- Tänzer ---------- */

  /** Lackschuh, der nach vorn zeigt. Der Ursprung ist die Stelle, mit der die Spitze auftippt. */
  function createShoe(side) {
    const black = createMaterial('#1c1119', { roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 });
    const white = createMaterial('#fff3da', { roughness: 0.22, clearcoat: 1 });
    const metal = createMaterial('#d9d3c7', { metalness: 0.9, roughness: 0.25 });
    const sole = block(0.68, 0.1, 1.95, createMaterial('#7d3f23'), { y: 0.13, z: -0.68 }, 0.33);
    const toePlate = block(0.5, 0.05, 0.5, metal, { y: 0.045, z: -0.02 }, 0.22);
    const heel = block(0.56, 0.22, 0.5, black, { y: 0.1, z: -1.36 }, 0.2);
    heel.position.y = 0.05;
    const toe = egg([0.35, 0.28, 0.42], white, { y: 0.24, z: -0.08 });
    const middle = egg([0.35, 0.38, 0.72], black, { y: 0.3, z: -0.72 });
    const back = egg([0.33, 0.46, 0.42], white, { y: 0.36, z: -1.28 });
    const collar = createSolid(new THREE.TorusGeometry(0.25, 0.055, 10, 28).rotateX(Math.PI / 2), black, { y: 0.74, z: -1.16 });
    const inside = rod(0.24, 0.02, createMaterial('#cf3f2c', { roughness: 0.9 }), { y: 0.73, z: -1.16 });
    const laces = [-0.5, -0.66, -0.82].map((z, index) => wire([[-0.17, 0.52 + index * 0.05, z], [0, 0.6 + index * 0.055, z], [0.17, 0.52 + index * 0.05, z]], 0.028, white, { isSmooth: true }));
    const root = new THREE.Group();
    root.add(sole, toePlate, heel, toe, middle, back, collar, inside, ...laces);
    root.rotation.order = 'YXZ';
    return { root, solids: [sole, toe, middle, back], yaw: side * 0.16 };
  }

  function createCane() {
    const wood = createMaterial('#1c1119', { roughness: 0.2, clearcoat: 1 });
    const white = createMaterial('#fff3da');
    const root = new THREE.Group();
    const stick = rod(0.085, 2.9, wood, { y: 1.65 });
    root.add(stick, rod(0.095, 0.42, white, { y: 0.21 }), rod(0.095, 0.3, white, { y: 3.05 }), ball(0.2, createMaterial('#f0ac1c', { metalness: 0.6, roughness: 0.25 }), { y: 3.32 }));
    return { root, solids: [stick], yaw: 0 };
  }

  function createHat() {
    const felt = createMaterial('#2b1a26', { roughness: 0.75, clearcoat: 0.12, side: THREE.DoubleSide });
    const outline = [[0, 0.95], [0.3, 0.92], [0.55, 0.78], [0.68, 0.52], [0.7, 0.1], [0.74, 0.02], [0.95, 0.0], [1.08, 0.07], [1.12, 0.17], [1.07, 0.12], [0.94, 0.05], [0.72, 0.05]]
      .map(([x, y]) => new THREE.Vector2(x, y));
    const crown = createSolid(new THREE.LatheGeometry(outline, 48), felt);
    const band = createSolid(new THREE.CylinderGeometry(0.715, 0.735, 0.2, 48, 1, true), createMaterial('#f0ac1c', { side: THREE.DoubleSide }), { y: 0.17 });
    const root = new THREE.Group();
    root.add(crown, band, disc(0.1, 0.06, createMaterial('#cf3f2c'), { x: 0.3, y: 0.17, z: 0.68 }));
    [crown, band].forEach((mesh) => Object.assign(mesh.userData, { action: 'hat', gesture: 'press' }));
    return { root, targets: [crown, band] };
  }

  Studio.dancerParts = { CASE, CAP, LEDGE, TONES, createKeys, createCase, createFootlights, createShoe, createCane, createHat };
})();
