/* Was der Rakete unterwegs begegnet. Jedes Ding hängt an einem Takt des Songs und kommt deshalb immer im passenden Teil vorbei. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { createMaterial, createSolid, COLORS } = Studio.kit;
  const { box, ball, egg, rod, wire, plate, createEyes } = Studio.shapes;

  const CREAM = '#fff6e3';
  const matte = (color) => createMaterial(color, { roughness: 0.9, clearcoat: 0.1 });

  const makers = {
    cloud: () => [[0, 0, 0.62], [-0.68, -0.12, 0.44], [0.7, -0.1, 0.48], [0.28, 0.32, 0.42]].map(([x, y, radius]) => ball(radius, matte(CREAM), { x, y })),
    bird: () => [
      egg([0.42, 0.3, 0.3], matte('#d9423f'), {}), createSolid(new THREE.ConeGeometry(0.1, 0.3, 12).rotateZ(-Math.PI / 2), matte('#e9ab22'), { x: 0.52 }),
      egg([0.12, 0.4, 0.2], matte('#a83230'), { x: -0.08, y: 0.3 }), ...createEyes(0.09, [[0.2, 0.12, 0.24]]),
    ],
    balloon: () => [
      egg([0.75, 0.85, 0.75], matte('#ee6a34'), { y: 0.6 }), egg([0.3, 0.87, 0.77], matte(CREAM), { y: 0.6 }), box(0.42, 0.34, 0.42, matte('#8d5a3a'), { y: -0.75 }),
      ...[-1, 1].map((side) => wire([[side * 0.4, -0.05, 0], [side * 0.18, -0.6, 0]], 0.025, matte(COLORS.darkInk))),
    ],
    star: () => {
      const outline = new THREE.Shape(Array.from({ length: 10 }, (_, index) => {
        const radius = index % 2 ? 0.17 : 0.4;
        const angle = (index / 10) * Math.PI * 2;
        return new THREE.Vector2(Math.sin(angle) * radius, Math.cos(angle) * radius);
      }));
      return [plate(outline, 0.16, createMaterial('#e9ab22', { roughness: 0.3 }), { z: 0.08 })];
    },
    satellite: () => [
      box(0.5, 0.6, 0.5, createMaterial('#a39da6', { metalness: 0.4 }), {}), ...[-1, 1].map((side) => box(0.95, 0.42, 0.06, createMaterial('#34657f'), { x: side * 0.8 })),
      rod(0.03, 0.5, createMaterial(COLORS.darkInk), { y: 0.5 }), ball(0.08, createMaterial('#d9423f'), { y: 0.78 }),
    ],
    planet: () => [
      ball(0.8, matte('#efa3a6'), {}), egg([0.81, 0.13, 0.81], matte('#d97a80'), { y: 0.2 }),
      createSolid(new THREE.TorusGeometry(1.2, 0.09, 10, 48).rotateX(Math.PI / 2 - 0.35), matte('#e9ab22'), {}),
    ],
    saucer: () => [
      egg([0.95, 0.24, 0.95], createMaterial('#8fbcd6', { roughness: 0.3 }), {}), egg([0.45, 0.45, 0.45], createMaterial('#a9d6bf', { roughness: 0.2 }), { y: 0.2 }),
      ...createEyes(0.12, [[-0.15, 0.36, 0.38], [0.15, 0.36, 0.38]]), ...[-0.6, 0, 0.6].map((x) => ball(0.09, createMaterial('#e9ab22'), { x, y: -0.1, z: 0.72 })),
    ],
  };

  /** Art, Takt, Seite und Tiefe, Größe. */
  const encounters = [
    ['cloud', 4.8, -5, -1, 1.2], ['cloud', 5.6, 4.4, 0.5, 1], ['bird', 6.4, -2.9, 1, 1.2], ['cloud', 7, 5.6, -1.4, 1.3], ['balloon', 7.8, -4.8, -0.6, 1.3],
    ['cloud', 8.6, 3.2, 1, 0.9], ['bird', 9.2, 5.2, 0.6, 1], ['cloud', 9.8, -3.6, 0.8, 1], ['balloon', 10.8, 4.7, -0.8, 1], ['cloud', 11.6, -5.4, -0.6, 1.1],
    ['satellite', 13.4, 4.6, -0.4, 1.3], ['planet', 15.2, -4.6, -1, 1.2], ['satellite', 17.2, -3.4, 0.6, 1], ['planet', 18.8, 5, -1, 0.9],
    ['saucer', 21.4, 4.4, 0, 1.3], ['satellite', 23.4, -4.6, 0, 1.1], ['planet', 25.4, 5.2, -1.4, 1.1], ['saucer', 27, -4.2, 0.4, 1],
    ['planet', 29.4, -5, -1.2, 1.3], ['saucer', 31.2, 4.6, 0, 1.2], ['satellite', 33, -4, 0.4, 1.2], ['planet', 34.8, 4.8, -1, 1],
    // Dazwischen Sterne, abwechselnd links und rechts. Der Sinus streut sie, ohne dass sie bei jedem Laden woanders sind.
    ...Array.from({ length: 34 }, (_, index) => {
      const side = index % 2 ? 1 : -1;
      return ['star', 12.6 + index * 0.72, side * (4 + Math.sin(index * 2.4) * 1.8), Math.cos(index * 1.7), 0.75 + Math.sin(index * 3.1) * 0.25];
    }),
  ];

  const REACH = { below: -4.2, above: 5.2, fade: 1.4 }; // Abstand zur Rakete, in dem ein Ding zu sehen ist
  const ROCKET_MIDDLE = 2.4;

  /**
   * @param {number} spread wie weit außen alles vorbeikommt, 1 ist die breite Rampe
   * @returns {{ root: THREE.Group, move: (altitudeOf: (bar: number) => number, altitude: number, visibility: number, time: number) => void }}
   */
  function createScenery(spread) {
    const root = new THREE.Group();
    const things = encounters.map(([kind, bar, x, z, size]) => {
      const group = new THREE.Group();
      group.add(...makers[kind]());
      group.position.set(x * spread, 0, z);
      group.traverse((node) => { node.castShadow = false; }); // Der Boden ist weit weg.
      root.add(group);
      return { group, bar, size };
    });
    return {
      root,
      move(altitudeOf, altitude, visibility, time) {
        root.visible = visibility > 0.01;
        if (!root.visible) return;
        things.forEach(({ group, bar, size }) => {
          const distance = altitudeOf(bar) - altitude;
          const edge = Math.min(distance - REACH.below, REACH.above - distance) / REACH.fade;
          group.visible = edge > 0;
          group.position.y = ROCKET_MIDDLE + distance;
          group.scale.setScalar(Math.max(size * Math.min(edge, 1) * visibility, 0.001));
          group.rotation.y = Math.sin(time * 0.9 + bar) * 0.4;
          group.rotation.z = Math.sin(time * 0.7 + bar * 2) * 0.12;
        });
      },
    };
  }

  Studio.createScenery = createScenery;
})();
