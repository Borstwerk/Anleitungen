/* Bauteile des Pedalbretts: Brett, Pedale, Kabel mit laufenden Lichtpunkten, Klangquelle und Trichter. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, shapes, pedals } = Studio;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, createKey, createKnob } = kit;
  const { block, ball, rod, wire } = shapes;

  const BODY_COLOR = '#4a2d3f';
  const PEDAL = { width: 2.24, depth: 3.5, top: 0.45 };
  const ANIMAL = { z: -0.68, scale: 1.12 };
  const PLUG = { x: 0.92, y: PEDAL.top, z: 0.42 }; // wo ein Kabel im Pedal steckt
  const SOURCES = [{ name: 'arpeggio', label: 'Arpeggio' }, { name: 'voice', label: 'Stimme' }, { name: 'beat', label: 'Beat' }];

  const createSteel = () => createMaterial('#d9d3c6', { metalness: 0.65, roughness: 0.28 });

  /** `slots` sind die Plätze der Pedale in der Reihenfolge, in der der Ton sie durchläuft. */
  function createLayout(isPortrait) {
    if (isPortrait) {
      return {
        isPortrait, width: 11.6, back: -8.7, front: 5.2, keySize: 1.5,
        slots: pedals.map((_, index) => ({ x: (index % 3 - 1) * 3.4, z: index < 3 ? -6.6 : -0.9 })),
        sourceKeys: SOURCES.map((_, index) => ({ x: -4.3 + index * 2.35, z: 3.35 })), play: { x: 4.3, z: 3.35 },
      };
    }
    return {
      isPortrait, width: 18.8, back: -3.3, front: 3.5, keySize: 1.2,
      slots: pedals.map((_, index) => ({ x: (index - 2.5) * 2.56, z: -1.1 })),
      sourceKeys: SOURCES.map((_, index) => ({ x: -6.4 + index * 1.9, z: 1.95 })), play: { x: 6.4, z: 1.95 },
      source: { x: -8.55, z: -0.7 }, horn: { x: 8.55, z: -0.7 },
    };
  }

  /* ---------- Brett ---------- */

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

  function createCasePrint({ width, front, back, sourceKeys, play, keySize, isPortrait }) {
    const middle = (front + back) / 2;
    const print = createPrint(width, front - back, (pen) => {
      pen.fillStyle = COLORS.ink;
      const caption = (text, { x, z }) => printText(pen, text, x, z - middle + keySize / 2 + 0.46, 0.36, { weight: 700, maxWidth: keySize + 0.5, align: 'center' });
      SOURCES.forEach(({ label }, index) => caption(label, sourceKeys[index]));
      caption('Start', play);
      if (!isPortrait) printText(pen, 'Effektzoo', 1.9, play.z - middle + 0.42, 1.25, { weight: 900, maxWidth: 5.6, align: 'center' });
    });
    print.position.set(0, 0.004, middle);
    return print;
  }

  const createBackPrint = ({ width, back }) => kit.createBackPrint(width, back, 'Plugins', 'Bitte nicht füttern. Sie fressen Höhen.', COLORS.ink);

  function createUnderside({ width, front, back }) {
    const nameplate = kit.createNameplate(Math.min(6.4, width - 2), 'Effektzoo 11', ['Sechs Tiere, artgerecht verkabelt.', 'Der Igel mag keine Streicheleinheiten.']);
    nameplate.position.set(0, -1.454, (front + back) / 2);
    return nameplate;
  }

  /* ---------- Pedale ---------- */

  function createPedal({ name, effect, color }) {
    const group = new THREE.Group();
    const handle = { action: 'pedal', name, gesture: 'slide' };
    const plate = block(PEDAL.width, PEDAL.top - 0.03, PEDAL.depth, createMaterial(color), { y: PEDAL.top }, 0.24);
    const title = createPrint(PEDAL.width, 0.62, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      printText(pen, effect, 0, 0.15, 0.44, { align: 'center', weight: 850, maxWidth: PEDAL.width - 0.3 });
    });
    title.position.set(0, PEDAL.top + 0.004, 1.38);
    const knob = createKnob({ x: -0.5, z: 0.72, radius: 0.33 });
    knob.position.y = PEDAL.top;
    knob.scale.y = 0.75;
    const lamp = createSolid(new THREE.SphereGeometry(0.13, 20, 12), createMaterial('#57333f', { emissive: '#ffb52e', emissiveIntensity: 0, roughness: 0.25 }), { x: 0.5, y: PEDAL.top + 0.04, z: 0.72 });
    const socket = rod(0.2, 0.04, createMaterial(COLORS.base), { x: 0.5, y: PEDAL.top + 0.01, z: 0.72 });
    const animal = Studio.createAnimal(name);
    const stand = new THREE.Group();
    stand.position.set(0, PEDAL.top, ANIMAL.z);
    stand.scale.setScalar(ANIMAL.scale);
    stand.add(animal.group);
    group.add(plate, title, knob, socket, lamp, stand);

    const targets = [plate, socket, lamp];
    animal.group.traverse((node) => { if (node.isMesh) targets.push(node); });
    targets.forEach((mesh) => { mesh.userData = handle; });
    knob.children.forEach((mesh) => { mesh.userData = { action: 'amount', name, gesture: 'dial' }; });
    return {
      name, group, animal, lamp, targets: [...targets, ...knob.children],
      /** @param {number} amount Reglerstellung von 0 bis 1 */
      turnKnob(amount) { knob.rotation.y = (0.5 - amount) * 4.7; },
    };
  }

  /* ---------- Kabel ---------- */

  const BEADS = 3;

  /** Kabel von Platz zu Platz. Die Lichtpunkte tragen die Farbe des Pedals, aus dem sie kommen. */
  function createCable(points, isDirect) {
    const group = new THREE.Group();
    const cord = wire(points, 0.055, createMaterial('#1c0f18', { roughness: 0.5 }), { isSmooth: true });
    const { path } = cord.geometry.parameters;
    const beads = Array.from({ length: isDirect ? BEADS : BEADS * 5 }, () => {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), new THREE.MeshBasicMaterial({ color: COLORS.ink }));
      group.add(bead);
      return bead;
    });
    group.add(cord, ...[points[0], points.at(-1)].map(([x, y, z]) => rod(0.12, 0.2, createSteel(), { x, y: y + 0.05, z })));
    return {
      group,
      /** @param {number} level Größe der Lichtpunkte von 0 bis 1 */
      flow({ clock, level, color }) {
        beads.forEach((bead, index) => {
          bead.visible = level > 0;
          path.getPointAt((clock * (isDirect ? 0.9 : 0.18) + index / beads.length) % 1, bead.position);
          bead.scale.setScalar(0.55 + level * 0.9);
          bead.material.color.set(color);
        });
      },
    };
  }

  function createCables({ slots, source, horn }) {
    const plug = ({ x, z }, side) => [x + side * PLUG.x, PLUG.y, z + PLUG.z];
    const arch = (from, to) => createCable([from, [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 0.55, (from[2] + to[2]) / 2], to], true);
    const between = slots.slice(1).map((slot, index) => {
      const from = plug(slots[index], 1);
      const to = plug(slot, -1);
      if (slots[index].z === slot.z) return arch(from, to);
      // Zeilenwechsel auf dem Hochkant-Brett: zwischen den Reihen nach vorn und zurück an den Anfang
      const middle = (slots[index].z + slot.z) / 2;
      const edge = Math.abs(from[0]) + 0.55;
      return createCable([from, [edge, 0.5, from[2] + 0.5], [edge - 0.4, 0.22, middle], [0, 0.22, middle], [-edge + 0.4, 0.22, middle], [-edge, 0.5, to[2] - 0.5], to], false);
    });
    return [
      source ? arch([source.x + 0.72, 0.1, source.z + 0.35], plug(slots[0], -1)) : null, ...between,
      horn ? arch(plug(slots.at(-1), 1), [horn.x - 0.62, 0.1, horn.z + 0.35]) : null,
    ];
  }

  /* ---------- Quelle und Trichter ---------- */

  function createXylophone() {
    const group = new THREE.Group();
    const mallet = new THREE.Group();
    mallet.add(rod(0.035, 0.9, createMaterial('#e8c48d'), { y: 0.45 }), ball(0.13, createMaterial('#d9423f'), {}));
    mallet.position.set(0.1, 0.5, 0.25);
    mallet.rotation.set(-0.5, 0, -0.5);
    group.add(
      ...['#d9423f', '#e9ab22', '#a9d6bf', '#8fbcd6'].map((color, index) => block(1.3 - index * 0.16, 0.12, 0.3, createMaterial(color), { y: 0.36, z: 0.62 - index * 0.38 }, 0.06)),
      ...[-0.34, 0.34].map((x) => block(0.12, 0.24, 1.7, createMaterial('#8b5d3b'), { x, y: 0.24, z: 0.05 }, 0.05)), mallet,
    );
    return { group, move(level) { mallet.position.y = 0.5 + (1 - Math.min(1, level * 2)) * 0.28; } };
  }

  function createSinger() {
    const { group: dentures, setMouth } = Studio.createDentures();
    const group = new THREE.Group();
    dentures.position.x = 0.55;
    group.add(dentures);
    group.scale.setScalar(0.62);
    return { group, move(level) { setMouth(Math.min(1, level * 1.4)); } };
  }

  function createDrum() {
    const skin = rod(0.6, 0.06, createMaterial('#fff6e3', { roughness: 0.6 }), { y: 0.86 });
    const group = new THREE.Group();
    group.add(rod(0.62, 0.78, createMaterial('#d9423f'), { y: 0.43 }), ...[0.08, 0.82].map((y) => rod(0.66, 0.09, createSteel(), { y })), skin);
    return { group, move(level) { skin.position.y = 0.89 - level * 0.1; } };
  }

  function createSourceFigures({ source }) {
    if (!source) return null;
    const figures = { arpeggio: createXylophone(), voice: createSinger(), beat: createDrum() };
    const group = new THREE.Group();
    group.position.set(source.x, 0, source.z);
    Object.values(figures).forEach((figure) => group.add(figure.group));
    return {
      group,
      show(name) { Object.entries(figures).forEach(([key, figure]) => { figure.group.visible = key === name; }); },
      move(level) { Object.values(figures).forEach((figure) => figure.move(level)); },
    };
  }

  /** Schalltrichter am Ende des Bretts. */
  function createHorn({ horn }) {
    if (!horn) return null;
    const brass = createMaterial('#e9ab22', { metalness: 0.45, roughness: 0.3, side: THREE.DoubleSide });
    const profile = [[0.1, 0], [0.12, 0.45], [0.2, 0.8], [0.42, 1.08], [0.72, 1.22]].map(([x, y]) => new THREE.Vector2(x, y));
    const bell = createSolid(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(24), 40), brass);
    const mouth = new THREE.Group();
    mouth.add(bell);
    mouth.rotation.set(0.95, 0, -0.18);
    mouth.position.set(0, 0.75, -0.35);
    const group = new THREE.Group();
    group.position.set(horn.x, 0, horn.z);
    group.add(mouth, rod(0.1, 0.85, brass, { y: 0.42, z: -0.35 }), block(0.85, 0.12, 0.85, createMaterial(COLORS.base), { y: 0.12, z: -0.3 }, 0.12));
    return { group, move(level) { mouth.scale.setScalar(1 + level * 0.2); } };
  }

  /* ---------- Tasten ---------- */

  const createSourceKeys = ({ sourceKeys, keySize }) => SOURCES.map(({ name }, index) => {
    const key = createKey({ size: keySize, color: '#efa3a6', hasLamp: false, drawCap: (pen) => drawSourceIcon(pen, name, keySize) });
    key.root.position.set(sourceKeys[index].x, 0, sourceKeys[index].z);
    key.cap.userData = { action: 'source', name, gesture: 'press' };
    return Object.assign(key, { name, level: 0 });
  });

  function drawSourceIcon(pen, name, size) {
    const unit = size / 10;
    pen.fillStyle = COLORS.darkInk;
    if (name === 'arpeggio') [2.6, 0.6, 1.6, -1.6].forEach((y, index) => pen.fillRect((index * 1.7 - 3.3) * unit, y * unit - unit, 1.3 * unit, 1.3 * unit));
    if (name === 'voice') {
      pen.beginPath();
      pen.ellipse(0, 0, 3 * unit, 1.9 * unit, 0, 0, Math.PI * 2);
      pen.fill();
      pen.fillStyle = '#fff6e3';
      pen.fillRect(-1.7 * unit, -1.35 * unit, 3.4 * unit, 0.95 * unit);
    }
    if (name === 'beat') {
      pen.beginPath();
      pen.arc(0, 0, 2.7 * unit, 0, Math.PI * 2);
      pen.arc(0, 0, 1.6 * unit, 0, Math.PI * 2, true);
      pen.fill();
    }
  }

  Studio.boardParts = {
    SOURCES, createLayout, createCase, createCasePrint, createBackPrint, createUnderside, createPedal, createCables, createSourceFigures, createHorn, createSourceKeys,
  };
})();
