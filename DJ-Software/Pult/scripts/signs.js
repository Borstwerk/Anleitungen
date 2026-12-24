/* Die Wegweiser auf dem Pult: Schilder mit Stationsnummern, jedes an dem Teil, um das es in der Station geht. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, createMaterial } = Studio.kit;
  const { rod, disc, label } = Studio.shapes;
  const { approach } = Studio;

  const HEAD = { radius: 0.56, depth: 0.12, lean: -0.62 }; // zum Betrachter gekippt
  const POLE = 1.1;
  const GROW = { gap: 0.07, speed: 9 };
  const CHOSEN = 1.35;
  const HOP = { height: 0.22, speed: 4, time: 3 };
  /** Abstand des Schilds von der Mitte seines Teils, damit es nichts verdeckt. */
  const OFFSETS = {
    'b.pitch': [-0.52, 1.95], cross: [0, -0.55], 'a.loop': [0, -0.55], 'b.echo': [0, -0.55], 'b.platter': [0, 0], 'a.mid': [-0.62, 0], 'a.play': [0, -0.6],
  };
  const PLACES = { screen: { x: -7.1, z: -3.45 } }; // kein Teil zum Anfassen, deshalb ein fester Platz

  function createSign({ color }, text) {
    const root = new THREE.Group();
    const paint = createMaterial(color, { emissive: color, emissiveIntensity: 0.42 });
    const head = new THREE.Group();
    head.position.y = POLE;
    head.rotation.x = HEAD.lean;
    const plate = disc(HEAD.radius, HEAD.depth, paint, {});
    const rim = disc(HEAD.radius + 0.07, HEAD.depth * 0.7, createMaterial('#fff6e3'), { z: -0.02 });
    head.add(rim, plate, label(0.95, 0.95, text, COLORS.darkInk, { z: HEAD.depth / 2 + 0.006 }));
    root.add(rod(0.05, POLE, createMaterial('#fff6e3'), { y: POLE / 2 }), head);
    return { root, head, meshes: [plate, rim], size: 0, age: 0 };
  }

  /**
   * @param {{ stations: object[], placeOf: (part: string) => { x: number, z: number }, isCalm: boolean, onPick: (folder: string) => void }} options
   *   `stations` mit `folder`, `color`, `number` und `desk.part`
   */
  function createSigns({ stations, placeOf, isCalm, onPick }) {
    const root = new THREE.Group();
    root.visible = false;
    const signs = stations.map((station) => {
      const { folder, number, desk: { part } } = station;
      const sign = createSign(station, String(number));
      const { x, z } = PLACES[part] ?? placeOf(part);
      const [right, front] = OFFSETS[part] ?? [0, 0];
      sign.root.position.set(x + right, 0.06, z + front);
      sign.meshes.forEach((mesh) => { mesh.userData = { action: 'sign', gesture: 'tap', onPress: () => onPick(folder) }; });
      root.add(sign.root);
      return { ...sign, folder };
    });
    let chosen = null;
    let age = 0; // Sekunden, seit die Schilder stehen

    function moveSign(sign, index, dt) {
      const isChosen = sign.folder === chosen;
      const target = age < index * GROW.gap && !isCalm ? 0 : 1;
      sign.size = isCalm ? 1 : approach(sign.size, target, GROW.speed, dt);
      const headSize = approach(sign.head.scale.x, isChosen ? CHOSEN : 1, 12, isCalm ? 1 : dt);
      sign.root.scale.setScalar(Math.max(sign.size, 0.001));
      sign.head.scale.setScalar(headSize);
      sign.age = isChosen ? sign.age + dt : 0;
      const isHopping = isChosen && !isCalm && sign.age < HOP.time;
      sign.head.position.y = POLE + (isHopping ? Math.abs(Math.sin(sign.age * HOP.speed)) * HOP.height : 0);
      return isHopping || Math.abs(sign.size - 1) > 0.004 || Math.abs(headSize - (isChosen ? CHOSEN : 1)) > 0.004;
    }

    return {
      root,
      meshes: signs.flatMap(({ meshes }) => meshes),
      /** @param {string | null} folder die gewählte Station */
      choose(folder) { chosen = folder; },
      /** Gibt zurück, ob sich noch etwas bewegt. */
      update(dt) {
        if (!root.visible) {
          age = 0;
          signs.forEach((sign) => { sign.size = 0; });
          return false;
        }
        age += dt;
        return signs.map((sign, index) => moveSign(sign, index, dt)).some(Boolean);
      },
    };
  }

  Studio.createSigns = createSigns;
})();
