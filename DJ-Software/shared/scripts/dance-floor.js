/* Die Tanzfläche hinter dem Pult. Sie zeigt, wie der Mix ankommt: tanzen, stolpern, Ohren zuhalten oder warten. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { createMaterial } = Studio.kit;
  const { egg, ball, rod, block, createEyes } = Studio.shapes;
  const { approach } = Studio;

  const FLOOR = -1.7;
  const BODY = { width: 0.62, height: 1, depth: 0.55 };
  /** x, z, Höhe über dem Boden, Größe, Farbe, Kopfbedeckung */
  const GUESTS = [
    [-6.7, -6.4, 1.75, 1.45, '#ee6a34', 'cap'], [-4.1, -6.6, 1.75, 1.6, '#a9d6bf'], [-1.4, -6.4, 1.75, 1.4, '#f0e2c4', 'bobble'],
    [1.3, -6.6, 1.75, 1.62, '#8fbcd6'], [4, -6.4, 1.75, 1.42, '#e9ab22', 'bobble'], [6.7, -6.6, 1.75, 1.55, '#efa3a6'],
    [-5.5, -8.7, 2.75, 1.55, '#b7a0d8'], [-2.8, -8.8, 2.75, 1.5, '#e9ab22', 'cap'], [0, -8.7, 2.75, 1.65, '#ee6a34'],
    [2.7, -8.8, 2.75, 1.5, '#a9d6bf', 'cap'], [5.4, -8.7, 2.75, 1.6, '#f0e2c4'],
  ];
  /** Winkel der Arme: 0 hängt, π zeigt nach oben. */
  const ARMS = { wait: 0.25, dance: 0.9, stumble: 1.5, mud: 1.7, cheer: 2.75 };
  const ELBOW = { mud: 2.3 }; // hält sich die Ohren zu, sonst ist der Arm gestreckt

  const ARRIVAL = [2, 8, 3, 1, 9, 7, 4, 0, 6, 10, 5]; // Reihenfolge, in der die Gäste kommen
  const HIDDEN = 3.2; // so weit steckt ein fehlender Gast unter dem Podest

  function createHat(kind, surface) {
    if (kind === 'cap') return [egg([0.44, 0.24, 0.42], surface, { y: 0.86 }), block(0.62, 0.08, 0.5, surface, { y: 0.84, z: 0.4 })];
    if (kind === 'bobble') return [egg([0.42, 0.34, 0.4], surface, { y: 0.84 }), ball(0.14, createMaterial('#fff6e3'), { y: 1.22 })];
    return [];
  }

  function createGuest([x, z, lift, size, color, hat], index) {
    const root = new THREE.Group();
    const skin = createMaterial(color, { roughness: 0.55 });
    const figure = new THREE.Group();
    figure.position.y = BODY.height;
    figure.add(egg([BODY.width, BODY.height, BODY.depth], skin, {}), ...createHat(hat, createMaterial('#3a2533')));
    createEyes(0.13, [[-0.2, 0.42, 0.44], [0.2, 0.42, 0.44]], [0, 0.35, 0.9]).forEach((eye) => figure.add(eye));
    const arms = [-1, 1].map((side) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.52, 0.12, 0.1);
      const forearm = new THREE.Group();
      forearm.position.y = -0.38;
      forearm.add(rod(0.1, 0.36, skin, { y: -0.18 }), ball(0.16, skin, { y: -0.38 }));
      arm.add(rod(0.1, 0.38, skin, { y: -0.19 }), ball(0.1, skin, { y: -0.38 }), forearm);
      figure.add(arm);
      return { arm, forearm, side };
    });
    root.add(figure);
    root.position.set(x, FLOOR + lift, z);
    root.scale.setScalar(size);
    // Jeder tanzt etwas anders, aber immer gleich, damit Bilder vergleichbar bleiben.
    return { root, figure, arms, offset: ((index * 37) % 11) / 11, raise: ARMS.wait, elbow: 0, bounce: 0, lean: 0, presence: null, ground: FLOOR + lift };
  }

  /** Ohne Angaben die ganze Tanzfläche. Eine andere Station kann einzelne Gäste ohne Podest aufstellen. */
  function createDanceFloor({ places = GUESTS, arrival = ARRIVAL, hasSteps = true } = {}) {
    const root = new THREE.Group();
    const guests = places.map(createGuest);
    guests.forEach((guest) => root.add(guest.root));
    const step = createMaterial('#49303f', { roughness: 0.9 });
    if (hasSteps) root.add(block(15.6, 1.75, 2, step, { y: FLOOR + 1.75, z: -6.5 }), block(15.6, 2.75, 2.2, step, { y: FLOOR + 2.75, z: -8.6 }));

    /** Wer dazukommt, steigt aus dem Podest. Beim ersten Bild steht gleich jeder an seinem Platz. */
    function arrive(guest, isHere, dt) {
      const target = isHere ? 1 : 0;
      guest.presence = guest.presence === null ? target : approach(guest.presence, target, 5, dt);
      if (Math.abs(guest.presence - target) < 0.002) guest.presence = target;
      guest.root.position.y = guest.ground - (1 - guest.presence) * HIDDEN;
      guest.root.visible = guest.presence > 0.02;
      return guest.presence !== target;
    }

    /**
     * @param {{ mood: string, beat: number, isCheering: boolean, energy: number, guests: number }} state
     * @returns {boolean} ob sich noch jemand bewegt
     */
    function update({ mood, beat, isCheering, energy, guests: count = places.length }, dt) {
      const pose = mood === 'dance' && isCheering ? 'cheer' : mood;
      let isMoving = mood !== 'wait';
      guests.forEach((guest, index) => {
        const { figure, arms, offset } = guest;
        if (arrive(guest, arrival.indexOf(index) < count, dt)) isMoving = true;
        const isOffBeat = mood === 'stumble';
        const own = beat + (isOffBeat ? offset * 1.7 : 0);
        const hop = Math.abs(Math.sin(own * Math.PI));
        const targets = {
          bounce: mood === 'wait' ? 0 : hop * (mood === 'mud' ? 0.05 : 0.12 + 0.22 * energy),
          lean: { wait: 0, mud: 0.08 * Math.sin(own * Math.PI), stumble: 0.34 * Math.sin(own * 2.3 + index), dance: 0.12 * Math.sin((own / 2 + offset) * Math.PI) }[mood],
          raise: ARMS[pose] + (['dance', 'cheer'].includes(pose) ? 0.35 * Math.sin((own + offset) * Math.PI) : 0),
          elbow: ELBOW[pose] ?? 0,
        };
        Object.entries(targets).forEach(([name, target]) => {
          guest[name] = approach(guest[name], target, name === 'bounce' ? 26 : 9, dt);
          if (Math.abs(guest[name] - target) > 0.004) isMoving = true;
        });
        figure.position.y = BODY.height + guest.bounce;
        figure.scale.y = 1 - (mood === 'mud' ? 0.06 : 0.05) * (1 - hop) * (mood === 'wait' ? 0 : 1);
        figure.rotation.z = guest.lean;
        arms.forEach(({ arm, forearm, side }) => {
          arm.rotation.z = side * guest.raise;
          forearm.rotation.z = side * guest.elbow;
        });
      });
      return isMoving;
    }

    return {
      root, update,
      /** Die Gäste als Gruppen. Wer sie nach `update` verschiebt, bestimmt ihren Platz selbst. */
      figures: guests.map((guest) => guest.root),
    };
  }

  Studio.createDanceFloor = createDanceFloor;
})();
