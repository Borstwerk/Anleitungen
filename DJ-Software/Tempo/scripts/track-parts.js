/* Bauteile der Laufbahn: Laufband mit Taktstrichen, zwei Läufer, das Band an ihren Beinen, Tasten und Anzeigetafel. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, canvasTexture, createKey, createNameplate, createBackPrint } = Studio.kit;
  const { block, ball, egg, rod, createEyes } = Studio.shapes;

  const FLOOR = -1.7;
  const LANES = { a: -1.35, b: 0.75 }; // z
  const BELT = { width: 15.4, depth: 1.8, spacing: 1.9 }; // `spacing` ist der Weg eines Schlags
  const RUNNER = { x: -4.9, scale: 1.15 };
  const CONSOLE = { y: -0.72, z: 2.85 };
  const TEMPO = { x: -1, length: 3.6 };
  const BOARD = { width: 11.4, tilt: 0.26, x: 2.5, y: 0.95, z: -3 }; // steht neben den Läufern, damit sie nichts verdecken
  const DECK_COLORS = { a: '#f0ac1c', b: '#f08aa6' };
  const RIBBON = { calm: '#2f9e74', tense: '#e5431f' };
  const MARKS = 10; // Striche je Band
  const BAR = 4;
  const BODY = { width: 0.62, height: 0.86, depth: 0.56, hip: 1.62 };
  const LEG = { thigh: 0.8, shin: 0.8, side: 0.24, swing: 0.55, knee: 1.2 };

  function createTreadmill() {
    const wood = createMaterial('#4a2f40', { roughness: 0.6 });
    const dark = createMaterial('#2b1a26', { roughness: 0.85 });
    const steel = createMaterial('#d8c9b0', { roughness: 0.25, metalness: 0.7 });
    const middle = (LANES.a + LANES.b) / 2;
    const bodies = [
      block(17, 1.62, 5, wood, { y: -0.06, z: middle }, 0.4),
      block(17, 0.98, 1.9, wood, { y: CONSOLE.y, z: CONSOLE.z }, 0.3),
      ...Object.values(LANES).map((z) => block(BELT.width, 0.1, BELT.depth, dark, { y: 0, z }, 0.05)),
    ];
    const rails = [-1, 1].flatMap((side) => Object.values(LANES).map((z) => {
      const roller = rod(0.17, BELT.depth, steel, { x: side * (BELT.width / 2 + 0.1), y: -0.06, z });
      roller.rotation.x = Math.PI / 2;
      return roller;
    }));
    const stripes = Object.entries(LANES).map(([name, z]) => (
      block(16.4, 0.1, 0.1, createMaterial(DECK_COLORS[name]), { y: 0.03, z: z + (name === 'a' ? -1 : 1) * (BELT.depth / 2 + 0.1) }, 0.04)));
    const label = createPrint(16, 1.8, (pen) => {
      pen.fillStyle = COLORS.ink;
      printText(pen, 'Tempo B', TEMPO.x, 0.8, 0.3, { align: 'center' });
      printText(pen, '−', TEMPO.x - TEMPO.length / 2 - 0.42, 0.13, 0.5, { align: 'center' });
      printText(pen, '+', TEMPO.x + TEMPO.length / 2 + 0.42, 0.13, 0.5, { align: 'center' });
    });
    label.position.set(0, CONSOLE.y + 0.006, CONSOLE.z);
    const back = createBackPrint(17, middle - 2.5, 'Gleichschritt', 'Erst das Tempo, dann der Schubs', COLORS.ink);
    const plate = createNameplate(8.4, 'Gleichschritt', ['Zwei Songs, ein Tempo', 'Nur mit zugebundenen Schuhen betreten']);
    plate.position.set(0, FLOOR - 0.004, 0);
    return { bodies, extras: [...rails, ...stripes, label, back, plate] };
  }

  /* ---------- Taktstriche ---------- */

  /** Vier Aufdrucke: ein Strich mit seiner Zahl im Takt. Die Eins ist breiter und heller. */
  function createMarkPrints() {
    return Array.from({ length: BAR }, (_, index) => {
      const print = createPrint(1.5, BELT.depth, (pen) => {
        const isOne = index === 0;
        pen.fillStyle = isOne ? '#fff6e3' : '#b59aa9';
        pen.fillRect(-0.75, -BELT.depth / 2 + 0.06, isOne ? 0.3 : 0.1, BELT.depth - 0.12);
        printText(pen, String(index + 1), isOne ? -0.34 : -0.52, 0.72, 0.62, { weight: 850 });
      });
      return print;
    });
  }

  /** Die Striche eines Bandes. Sie laufen von rechts nach links unter dem Läufer durch. */
  function createMarks(z, prints) {
    const group = new THREE.Group();
    const marks = Array.from({ length: MARKS }, () => {
      const mark = new THREE.Mesh(prints[0].geometry, prints[0].material);
      mark.receiveShadow = true;
      mark.position.set(0, 0.012, z);
      group.add(mark);
      return mark;
    });

    /** @param {number} beat Schlag laut Raster, der gerade unter dem Fuß liegt */
    function show(beat) {
      const edge = BELT.width / 2;
      const first = Math.ceil(beat - (edge + RUNNER.x) / BELT.spacing);
      marks.forEach((mark, index) => {
        const count = first + index;
        // Der Strich liegt am linken Rand seines Aufdrucks und soll unter dem auftretenden Fuß stehen.
        const x = RUNNER.x + 0.45 + (count - beat) * BELT.spacing;
        mark.position.x = x + 0.75;
        mark.visible = x > -edge && x + 1.1 < edge;
        mark.material = prints[((count % BAR) + BAR) % BAR].material;
      });
    }

    return { group, show };
  }

  /* ---------- Läufer ---------- */

  function createLeg(side, skin, shoe) {
    const hip = new THREE.Group();
    hip.position.set(0, BODY.hip, side * LEG.side);
    const knee = new THREE.Group();
    knee.position.y = -LEG.thigh;
    const ankle = new THREE.Object3D();
    ankle.position.y = -LEG.shin * 0.72;
    knee.add(rod(0.1, LEG.shin, skin, { y: -LEG.shin / 2 }), egg([0.26, 0.13, 0.16], shoe, { x: 0.1, y: -LEG.shin + 0.06 }), ankle);
    hip.add(rod(0.11, LEG.thigh, skin, { y: -LEG.thigh / 2 }), ball(0.11, skin, { y: -LEG.thigh }), knee);
    return { hip, knee, ankle };
  }

  /** @param {'a' | 'b'} name @param {number} tiedSide welches Bein festgebunden ist: 1 vorn, -1 hinten */
  function createRunner(name, tiedSide) {
    const root = new THREE.Group();
    const skin = createMaterial(DECK_COLORS[name], { roughness: 0.5 });
    const shoe = createMaterial('#fff6e3', { roughness: 0.4 });
    const band = createMaterial(name === 'a' ? '#ee6a34' : '#7a3f78', { roughness: 0.6 });
    const figure = new THREE.Group();
    figure.position.y = BODY.hip;
    const torso = new THREE.Group();
    torso.rotation.y = 0.82; // läuft nach rechts, zeigt aber sein Gesicht
    const headband = createSolid(new THREE.TorusGeometry(0.47, 0.07, 12, 48).rotateX(Math.PI / 2), band, { y: BODY.height * 1.28 });
    headband.scale.set(1.06, 1.3, 0.97);
    torso.add(egg([BODY.width, BODY.height, BODY.depth], skin, { y: BODY.height * 0.72 }), headband);
    createEyes(0.15, [[-0.22, 0.88, 0.45], [0.22, 0.88, 0.45]], [0.25, 0, 0.9]).forEach((eye) => torso.add(eye));
    const badge = Studio.shapes.label(0.5, 0.5, name.toUpperCase(), COLORS.darkInk, { y: 0.4, z: BODY.depth + 0.02 }, '#fff6e3');
    torso.add(badge);
    figure.add(torso);
    const arms = [-1, 1].map((side) => {
      const arm = new THREE.Group();
      arm.position.set(0, 0.72, side * 0.52);
      const forearm = new THREE.Group();
      forearm.position.y = -0.34;
      forearm.add(rod(0.085, 0.32, skin, { y: -0.16 }), ball(0.14, skin, { y: -0.34 }));
      arm.add(rod(0.09, 0.34, skin, { y: -0.17 }), ball(0.09, skin, { y: -0.34 }), forearm);
      figure.add(arm);
      return { arm, forearm, side };
    });
    const tied = createLeg(tiedSide, skin, shoe);
    const free = createLeg(-tiedSide, skin, shoe);
    root.add(figure, tied.hip, free.hip);
    root.position.set(RUNNER.x, 0, LANES[name]);
    root.scale.setScalar(RUNNER.scale);
    return { root, figure, torso, arms, tied, free };
  }

  /** Das Tuch: ein Ring um jeden Knöchel und das Stück dazwischen. Es dehnt sich, wenn die Beine nicht zusammen laufen. */
  function createRibbon(...ankles) {
    const material = createMaterial(RIBBON.calm, { roughness: 0.6 });
    const mesh = createSolid(new THREE.CylinderGeometry(0.13, 0.13, 1, 16), material);
    ankles.forEach((ankle) => ankle.add(rod(0.17, 0.2, material)));
    const calm = new THREE.Color(RIBBON.calm);
    const tense = new THREE.Color(RIBBON.tense);
    const up = new THREE.Vector3(0, 1, 0);
    const from = new THREE.Vector3();
    const to = new THREE.Vector3();
    return {
      mesh,
      /** @param {number} tension 0 locker, 1 gespannt */
      connect(root, tension) {
        const [first, second] = ankles;
        root.worldToLocal(first.getWorldPosition(from));
        root.worldToLocal(second.getWorldPosition(to));
        const length = from.distanceTo(to);
        mesh.position.copy(from).add(to).multiplyScalar(0.5);
        mesh.quaternion.setFromUnitVectors(up, to.sub(from).normalize());
        mesh.scale.set(1 - tension * 0.45, length, 1 - tension * 0.45);
        material.color.lerpColors(calm, tense, tension);
      },
    };
  }

  /* ---------- Bedienfeld und Tafel ---------- */

  /** Name, Aufdruck, x, Farbe */
  const KEYS = [
    ['start', 'Start', -6.9, '#f3bd2e'], ['startA', 'A', -5.6, DECK_COLORS.a], ['startB', 'B', -4.45, DECK_COLORS.b],
    ['slower', '‹‹', 2.5, '#8fbcd6'], ['faster', '››', 3.65, '#8fbcd6'], ['sync', 'Sync', 6, '#a9d6bf'],
  ];

  function createKeys() {
    return new Map(KEYS.map(([name, text, x, color]) => {
      const key = createKey({
        size: 0.95, color, hasLamp: false,
        drawCap(pen) {
          pen.fillStyle = COLORS.darkInk;
          printText(pen, text, 0, 0.13, 0.4, { align: 'center', maxWidth: 0.72, weight: 850 });
        },
      });
      key.root.position.set(x, CONSOLE.y, CONSOLE.z);
      return [name, Object.assign(key, { press: 0, isOn: false })];
    }));
  }

  function createBoardStand({ canvas, aspect }) {
    const height = BOARD.width / aspect;
    const group = new THREE.Group();
    const texture = canvasTexture(canvas);
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    const frame = createSolid(roundedBox(BOARD.width + 0.5, 0.3, height + 0.5, 0.25, 0.08).rotateX(Math.PI / 2), createMaterial('#2b1a26'));
    const picture = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.width, height), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
    picture.position.z = 0.01;
    const posts = [-1, 1].map((side) => rod(0.14, 4, createMaterial('#4a2f40'), { x: side * 4.2, y: -height / 2 - 1.6, z: -0.22 }));
    group.add(frame, picture, ...posts);
    group.position.set(BOARD.x, BOARD.y + height / 2, BOARD.z);
    group.rotation.x = -BOARD.tilt;
    return { group, frame, texture };
  }

  Studio.trackParts = {
    LANES, TEMPO, CONSOLE, RUNNER, LEG,
    createTreadmill, createMarkPrints, createMarks, createRunner, createRibbon, createKeys, createBoardStand,
  };
})();
