/* Bauteile der Castingbühne: Podest mit Falltüren, Schilder, Vorhang. Der Boden darunter liegt bei y = -1.7. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, createMaterial, createPrint, printText, orientPrint, createBackPrint, createNameplate } = Studio.kit;
  const { RIGHT, FRONT, DOWN, block, box, rod, ball } = Studio.shapes;

  const GROUND = -1.7;
  const TRAP = { width: 2.06, depth: 1.7 };
  const SIGN = { width: 2.3, height: 1.2 };
  const GUEST_SIZE = 1.22;

  /** `steps`: Podeste von vorn nach hinten. Auf dem Handy stehen die Kandidaten in zwei Reihen, sonst wären die Schilder zu klein. */
  const LAYOUTS = {
    wide: { width: 15.6, depth: 4.2, curtain: 4.6, steps: [{ height: 3, z: 0.35, depth: 3.5, xs: [-6.4, -3.84, -1.28, 1.28, 3.84, 6.4] }] },
    narrow: { width: 8.4, depth: 6.2, curtain: 4.2, steps: [{ height: 2.7, z: 1.75, depth: 2.7, xs: [-2.6, 0, 2.6] }, { height: 6.4, z: -1.2, depth: 3.2, xs: [-2.6, 0, 2.6] }] },
  };
  /** Farbe und Kopfbedeckung in der Reihenfolge von `djPrograms`. Die Farben haben nichts mit den Marken zu tun. */
  const LOOKS = [['#efa3a6', 'cap'], ['#a9d6bf'], ['#e9ab22', 'bobble'], ['#8fbcd6'], ['#ee6a34', 'cap'], ['#f0e2c4', 'bobble']];

  /** Stellplätze in der Reihenfolge der Programme. */
  const spotsOf = ({ steps }) => steps.flatMap(({ height, z, depth, xs }) => xs.map((x) => ({ x, y: GROUND + height, z, lift: height, front: z + depth / 2 })));

  function createPodium({ width, depth, curtain, steps }) {
    const root = new THREE.Group();
    const wood = createMaterial('#6d4a63', { emissive: '#6d4a63', emissiveIntensity: 0.22 });
    const last = steps.at(-1);
    const top = GROUND + last.height;
    const back = last.z - last.depth / 2;
    steps.forEach((step) => root.add(block(width, step.height, step.depth, wood, { y: GROUND + step.height, z: step.z }, 0.2)));

    // Der Vorhang besteht aus dicken Falten, abwechselnd hell und dunkel.
    const folds = Math.round(width / 0.52);
    const cloths = ['#8c2f45', '#a53b50'].map((color) => createMaterial(color, { roughness: 0.85, clearcoat: 0 }));
    for (let index = 0; index < folds; index++) {
      root.add(rod(0.3, curtain, cloths[index % 2], { x: (index - (folds - 1) / 2) * 0.52, y: top + curtain / 2, z: back + 0.3 }));
    }
    const brass = createMaterial('#e9ab22', { roughness: 0.3 });
    const rail = rod(0.12, width + 0.3, brass, { y: top + curtain, z: back + 0.3 });
    rail.rotation.z = Math.PI / 2;
    root.add(rail, ...[-1, 1].map((side) => ball(0.24, brass, { x: side * (width / 2 + 0.2), y: top + curtain, z: back + 0.3 })));

    const motto = createBackPrint(width, back, 'Hinterausgang', 'Bitte leise fallen.', COLORS.ink);
    motto.position.y = top - 1;
    const nameplate = createNameplate(Math.min(width - 2, 6.4), 'Castingbühne', ['Sechs Kandidaten, sechs Falltüren.', 'Unten liegt eine weiche Matte.']);
    nameplate.position.set(0, GROUND - 0.004, steps[0].z);
    root.add(motto, nameplate);
    return { root, top: top + curtain + 0.3 };
  }

  /** Loch mit zwei Klappen. `open(share)` klappt sie nach unten weg. */
  function createTrap({ x, y, z }) {
    const root = new THREE.Group();
    root.position.set(x, y, z);
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(TRAP.width, TRAP.depth).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#12090f' }));
    hole.position.y = 0.006;
    const surface = createMaterial('#8a6480');
    const lids = [-1, 1].map((side) => {
      const hinge = new THREE.Group();
      hinge.position.set(side * (TRAP.width / 2), 0.05, 0);
      hinge.add(box(TRAP.width / 2 - 0.02, 0.05, TRAP.depth, surface, { x: -side * TRAP.width / 4 }));
      root.add(hinge);
      return { hinge, side };
    });
    root.add(hole);
    return { root, open(share) { lids.forEach(({ hinge, side }) => { hinge.rotation.z = side * share * 1.5; }); } };
  }

  /** Schild vor einem Kandidaten: oben der Name, unten Preis oder Urteil, daneben eine Lampe. */
  function createSign(name, { x, y, front }) {
    const root = new THREE.Group();
    root.position.set(x, y - 0.82, front);
    const board = createMaterial(COLORS.ink, { emissive: COLORS.ink, emissiveIntensity: 0.38 }); // Die Vorderseite liegt sonst im Schatten.
    const panel = block(SIGN.width, SIGN.height, 0.12, board, { y: SIGN.height / 2, z: 0.06 }, 0.1);
    const lamp = ball(0.11, new THREE.MeshStandardMaterial({ color: '#57333f', emissive: '#000000', emissiveIntensity: 1.5, roughness: 0.3 }), { y: SIGN.height / 2 + 0.02, z: 0.1 });
    const lines = new Map();
    let current = null;

    function createLine(text, height, size, weight) {
      const print = createPrint(SIGN.width - 0.16, height, (pen) => {
        pen.fillStyle = COLORS.darkInk;
        printText(pen, text, 0, size * 0.36, size, { align: 'center', weight, maxWidth: SIGN.width - 0.3 });
      });
      orientPrint(print, RIGHT, FRONT, DOWN);
      return print;
    }
    const title = createLine(name, 0.56, 0.5, '850 condensed');
    title.position.set(0, 0.2, 0.125);
    root.add(panel, lamp, title);

    return {
      root, panel, board, lamp: lamp.material,
      /** Jede Aufschrift wird einmal gedruckt und danach nur noch ein- und ausgeblendet. */
      write(text) {
        if (current) current.visible = false;
        if (!lines.has(text)) {
          const line = createLine(text, 0.44, 0.33, 600);
          line.position.set(0, -0.28, 0.125);
          root.add(line);
          lines.set(text, line);
        }
        current = lines.get(text);
        current.visible = true;
      },
    };
  }

  /** Unsichtbarer Körper über einem Kandidaten, damit er leicht zu treffen ist. */
  function createHit(name, { x, y, z }) {
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.7, 1.2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.set(x, y + 1.35, z);
    hit.userData = { action: 'program', gesture: 'tap', name };
    return hit;
  }

  Studio.castingParts = { LAYOUTS, LOOKS, GUEST_SIZE, GROUND, spotsOf, createPodium, createTrap, createSign, createHit };
})();
