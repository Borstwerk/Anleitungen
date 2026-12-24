/* Bauteile des Plattenspielers: Gehäuse, Teller, Kursplatte und Tonarm. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, canvasTexture, createNameplate, createBackPrint } = Studio.kit;
  const { rod, ball, block, wire } = Studio.shapes;
  const { recordGrooves: { grooveAt, LABEL, VINYL, OPACITY }, tonearm } = Studio;

  const FULL_TURN = Math.PI * 2;
  const CASE = { width: 13.6, depth: 9.8, height: 1.5 };
  const RECORD = { radius: 4.15, x: -1.6, z: 0, top: 0.36 };
  const FACE_PIXELS = 2048;
  const STROBE_DOTS = 60;
  const NUMBER_ANGLES = [0.25, 0.25 + FULL_TURN / 3, 0.25 + (2 * FULL_TURN) / 3];
  const ARM_HEIGHT = 0.95;
  const LIFTED = 0.075; // Radiant

  /** Große, glatte Scheibe. */
  const plate = (radius, height, surface, y) => createSolid(new THREE.CylinderGeometry(radius, radius, height, 128), surface, { y });

  function createCase() {
    const group = new THREE.Group();
    group.add(
      createSolid(roundedBox(CASE.width, CASE.height, CASE.depth, 0.6, 0.14), createMaterial(COLORS.body)),
      createSolid(roundedBox(CASE.width - 0.6, 0.4, CASE.depth - 0.6, 0.5, 0.05), createMaterial(COLORS.base, { roughness: 0.9 }), { y: -CASE.height + 0.05 }),
    );
    return group;
  }

  function createPrints() {
    const print = createPrint(CASE.width, CASE.depth, (pen) => {
      pen.fillStyle = COLORS.ink;
      printText(pen, 'Auflegen', CASE.width / 2 - 0.55, CASE.depth / 2 - 0.5, 0.5, { align: 'right', weight: 850 });
    });
    print.position.y = 0.006;
    const nameplate = createNameplate(8.6, 'Kursplatte', ['Neun Stationen, 31 Umdrehungen pro Minute.', 'Eine Umdrehung ist ein Takt.']);
    nameplate.position.y = -CASE.height - 0.36;
    return [print, nameplate, createBackPrint(CASE.width, -CASE.depth / 2, 'Auflegen', 'Bitte nicht auf die Rillen fassen.', COLORS.ink)];
  }

  /** Teller mit Leuchtpunkten am Rand, daran sieht man, dass er sich dreht. */
  function createPlatter() {
    const group = new THREE.Group();
    const radius = RECORD.radius + 0.22;
    group.add(plate(radius, 0.22, createMaterial('#cdbfa8', { roughness: 0.3, metalness: 0.5 }), 0.13));
    const dots = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.09, 0.15), createMaterial(COLORS.darkInk), STROBE_DOTS);
    const place = new THREE.Object3D();
    for (let index = 0; index < STROBE_DOTS; index++) {
      const angle = (index / STROBE_DOTS) * FULL_TURN;
      place.position.set(Math.cos(angle) * radius, 0.13, Math.sin(angle) * radius);
      place.rotation.y = -angle;
      place.updateMatrix();
      dots.setMatrixAt(index, place.matrix);
    }
    group.add(dots);
    return group;
  }

  /** Zeichnet die Rillen neu, sobald sich der Lernstand ändert. */
  function createFace(stations) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = FACE_PIXELS;
    const pen = canvas.getContext('2d');
    const texture = canvasTexture(canvas, 16);
    const scale = FACE_PIXELS / 2 / RECORD.radius;

    function ring(share, width, style) {
      pen.strokeStyle = style;
      pen.lineWidth = width;
      pen.beginPath();
      pen.arc(0, 0, share * RECORD.radius, 0, FULL_TURN);
      pen.stroke();
    }

    function drawGroove({ color, state }, index, isDone) {
      const { inner, outer, middle } = grooveAt(index, stations.length);
      pen.globalAlpha = isDone ? OPACITY.done : OPACITY[state];
      ring(middle, (outer - inner) * RECORD.radius, color);
      pen.globalAlpha = 1;
      if (state === 'planned') return; // ungepresst, also glatt
      for (let share = inner + 0.006; share < outer - 0.003; share += 0.0085) ring(share, 0.007, isDone ? 'rgba(31, 16, 25, 0.34)' : 'rgba(240, 226, 196, 0.17)');
      pen.fillStyle = isDone ? COLORS.darkInk : COLORS.ink;
      NUMBER_ANGLES.forEach((angle) => {
        pen.save();
        pen.rotate(angle);
        printText(pen, String(index + 1), 0, -middle * RECORD.radius + 0.088, 0.25, { align: 'center', weight: 850 });
        pen.restore();
      });
    }

    function draw(done) {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.fillStyle = VINYL;
      pen.fillRect(0, 0, FACE_PIXELS, FACE_PIXELS);
      pen.translate(FACE_PIXELS / 2, FACE_PIXELS / 2);
      pen.scale(scale, scale);
      stations.forEach((station, index) => drawGroove(station, index, done[index]));
      pen.fillStyle = COLORS.ink;
      pen.beginPath();
      pen.arc(0, 0, LABEL * RECORD.radius, 0, FULL_TURN);
      pen.fill();
      texture.needsUpdate = true;
    }

    const geometry = new THREE.CircleGeometry(RECORD.radius - 0.02, 128).rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ map: texture, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28 }));
    mesh.receiveShadow = true;
    return { mesh, draw };
  }

  /** Platte mit Rillen. `lights` hebt je Station eine Rille hervor. */
  function createRecord(stations) {
    const group = new THREE.Group();
    group.position.set(RECORD.x, 0, RECORD.z);
    const vinyl = plate(RECORD.radius, 0.12, createMaterial(VINYL, { roughness: 0.38, clearcoat: 0.7 }), RECORD.top - 0.062);
    const face = createFace(stations);
    face.mesh.position.y = RECORD.top;
    const pin = rod(0.07, 0.34, createMaterial('#d8c9b0', { roughness: 0.2, metalness: 0.8 }), { y: RECORD.top + 0.12 });
    const lights = stations.map(({ color }, index) => {
      const { inner, outer } = grooveAt(index, stations.length);
      const light = new THREE.Mesh(
        new THREE.RingGeometry(inner * RECORD.radius, outer * RECORD.radius, 128).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }),
      );
      light.position.y = RECORD.top + 0.006;
      light.visible = false;
      return light;
    });
    group.add(createPlatter(), vinyl, face.mesh, pin, ...lights);
    return { group, surface: face.mesh, draw: face.draw, lights };
  }

  /** Der Arm zeigt in seiner Gruppe nach rechts, `aim` dreht ihn über die Platte. */
  function createTonearm() {
    const root = new THREE.Group();
    root.position.set(RECORD.x + tonearm.PIVOT.x * RECORD.radius, 0, tonearm.PIVOT.z * RECORD.radius);
    const metal = createMaterial('#e6dac6', { roughness: 0.22, metalness: 0.65 });
    const dark = createMaterial(COLORS.darkInk, { roughness: 0.4 });
    const length = tonearm.LENGTH * RECORD.radius;
    const swing = new THREE.Group();
    const lever = new THREE.Group();
    swing.position.y = ARM_HEIGHT;
    swing.add(lever);
    const drop = ARM_HEIGHT - RECORD.top;
    lever.add(
      wire([[0, 0, 0], [length * 0.3, 0, 0.1], [length * 0.7, -0.05, -0.16], [length - 0.55, -drop * 0.42, -0.03]], 0.085, metal, { isSmooth: true }),
      wire([[-1.25, 0, 0], [0, 0, 0]], 0.085, metal),
    );
    const weight = rod(0.42, 0.62, dark, { x: -0.95 });
    weight.rotation.z = Math.PI / 2;
    const head = block(0.86, 0.2, 0.42, createMaterial('#ee6a34'), { x: length - 0.22, y: -drop * 0.42 + 0.1 });
    const needle = createSolid(new THREE.ConeGeometry(0.05, 0.3, 12).rotateX(Math.PI), metal, { x: length, y: -drop + 0.15 });
    lever.add(weight, head, needle, ball(0.27, dark, {}));
    root.add(rod(0.78, 0.22, dark, { y: 0.11 }), rod(0.42, ARM_HEIGHT - 0.1, metal, { y: (ARM_HEIGHT - 0.1) / 2 }), swing);

    const rest = rod(0.1, 0.72, dark, { x: root.position.x, y: 0.36, z: root.position.z + length * 0.62 });
    return {
      root, rest, head,
      /** @param {number} angle siehe tonearm.js, @param {number} lift 0 liegt auf, 1 ist ganz oben */
      aim(angle, lift) {
        swing.rotation.y = -angle;
        lever.rotation.z = lift * LIFTED;
      },
    };
  }

  Studio.turntableParts = { CASE, RECORD, createCase, createPrints, createRecord, createTonearm };
})();
