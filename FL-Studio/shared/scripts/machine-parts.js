/* Bauteile der Lernmaschine: Gehäuse, Frontplatte, Rückseite, Bildschirm. */
(() => {
  'use strict';

  const { THREE } = window;
  const { groups, kit } = window.Studio;
  const { COLORS, roundedBox, canvasTexture, createPrint, printText, orientPrint, createNameplate, createKey } = kit;

  /** Zusammenhängende Tasten derselben Gruppe innerhalb einer Reihe. */
  function groupRuns(layout, keys) {
    const runs = [];
    keys.forEach((key, index) => {
      const { row } = layout.keys[index];
      const last = runs.at(-1);
      if (last && last.group === key.group && last.row === row) last.to = index;
      else runs.push({ group: key.group, row, from: index, to: index });
    });
    return runs;
  }

  function createFaceplate(layout, keys) {
    const half = layout.keySize / 2;
    return createPrint(layout.width, layout.depth, (pen) => {
      pen.fillStyle = COLORS.ink;
      keys.forEach((key, index) => {
        const { x, z } = layout.keys[index];
        printText(pen, key.keyLabel, x - half + 0.24, z + half + 0.36, 0.21, { maxWidth: layout.keySize - 0.24 });
      });
      for (const run of groupRuns(layout, keys)) {
        const left = layout.keys[run.from].x - half;
        const right = layout.keys[run.to].x + half;
        const z = layout.keys[run.from].z + half + 0.56;
        pen.fillStyle = groups[run.group].color;
        pen.fillRect(left, z, right - left, 0.045);
      }
      pen.fillStyle = COLORS.ink;
      const { knob, play, speaker } = layout;
      if (speaker) {
        printText(pen, 'Tempo', knob.x, knob.z + 1.16, 0.2, { align: 'center' });
        printText(pen, 'Start', play.x, play.z + 1.16, 0.2, { align: 'center' });
        printText(pen, 'Lernmaschine 16', speaker.left, speaker.far - 0.32, 0.27, { weight: 800 });
      }
    });
  }

  function createBody(layout) {
    const group = new THREE.Group();
    const shell = new THREE.Mesh(
      roundedBox(layout.width, layout.height, layout.depth, 0.6, 0.14),
      new THREE.MeshPhysicalMaterial({ color: COLORS.body, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.45 }),
    );
    const base = new THREE.Mesh(
      roundedBox(layout.width - 0.5, 0.35, layout.depth - 0.5, 0.5, 0.05),
      new THREE.MeshStandardMaterial({ color: COLORS.base, roughness: 0.9 }),
    );
    base.position.y = -layout.height + 0.05;
    group.add(shell, base);
    group.children.forEach((mesh) => { mesh.castShadow = true; mesh.receiveShadow = true; });
    return group;
  }

  /** Rückseite mit Buchsen. Man sieht sie erst, wenn man das Gerät dreht. */
  function createBackPanel(layout) {
    const labels = ['Strom', 'MIDI', 'Links', 'Rechts', 'Kopfhörer'];
    const pitch = layout.isPortrait ? 1.42 : 1.9;
    const socketX = (index) => (index - (labels.length - 1) / 2) * pitch;
    const group = new THREE.Group();

    const print = createPrint(layout.width - 0.6, 0.9, (pen) => {
      pen.fillStyle = COLORS.ink;
      labels.forEach((label, index) => printText(pen, label, socketX(index), 0.4, 0.2, { align: 'center' }));
    });
    orientPrint(print, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0));
    print.position.z = -0.004;

    const ringMaterial = new THREE.MeshStandardMaterial({ color: COLORS.ink, roughness: 0.35, metalness: 0.3 });
    const holeMaterial = new THREE.MeshStandardMaterial({ color: COLORS.well, roughness: 1 });
    labels.forEach((_, index) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 12, 32), ringMaterial);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.19, 28).rotateY(Math.PI), holeMaterial);
      ring.position.set(-socketX(index), 0.16, 0);
      hole.position.set(-socketX(index), 0.16, -0.008);
      ring.castShadow = true;
      group.add(ring, hole);
    });
    group.add(print);
    group.position.set(0, -layout.height / 2, -layout.depth / 2);
    return group;
  }

  /** Unterseite mit Füßen und Typenschild. */
  function createUnderside(layout) {
    const group = new THREE.Group();
    const footX = layout.width / 2 - 0.95;
    const footZ = layout.depth / 2 - 0.95;
    const rubber = new THREE.MeshStandardMaterial({ color: '#0f080c', roughness: 1 });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.17, 32), rubber);
      foot.position.set(x * footX, -0.075, z * footZ);
      foot.castShadow = true;
      group.add(foot);
    }
    const plate = createNameplate(Math.min(layout.width - 1.4, 8.4), 'Lernmaschine 16', [
      '15 Stationen, 1 Song, 0 Audiodateien.',
      'Jeder Klang wird im Browser live berechnet.',
      'Umgedreht und nachgesehen? So lernt man Geräte kennen.',
    ]);
    plate.position.y = -0.006;
    group.add(plate);
    group.position.y = -layout.height - 0.3;
    return group;
  }

  function createSpeaker({ left, right, near, far }) {
    const pitch = 0.27;
    const columns = Math.floor((right - left) / pitch);
    const rows = Math.floor((near - far) / (pitch * 0.86));
    const holes = new THREE.InstancedMesh(
      new THREE.CircleGeometry(0.082, 18).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: COLORS.well, roughness: 1 }),
      columns * rows,
    );
    const matrix = new THREE.Matrix4();
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const x = left + 0.09 + (column + (row % 2) / 2) * pitch;
        holes.setMatrixAt(row * columns + column, matrix.makeTranslation(x, 0.006, far + row * pitch * 0.86));
      }
    }
    return holes;
  }

  function createStationKey(key, index, size) {
    return createKey({
      size,
      color: groups[key.group].color,
      hasLamp: index < window.Studio.stations.length,
      drawCap(pen) {
        pen.fillStyle = COLORS.darkInk;
        const label = index < window.Studio.stations.length ? String(index + 1) : '?';
        printText(pen, label, -size / 2 + 0.2, size / 2 - 0.24, 0.62, { weight: 800 });
      },
    });
  }

  function createScreen({ x, z, width, depth }, canvas) {
    const group = new THREE.Group();
    const bezel = new THREE.Mesh(
      roundedBox(width + 0.34, 0.7, depth + 0.34, 0.24, 0.07),
      new THREE.MeshPhysicalMaterial({ color: '#150b10', roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
    );
    bezel.castShadow = true;
    const texture = canvasTexture(canvas);
    // Leuchtet selbst: ohne Beleuchtung und ohne Tonwertkorrektur bleibt die Schrift klar.
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
    );
    glass.position.y = 0.006;
    group.add(bezel, glass);
    group.position.set(x, 0.4, z);
    group.rotation.x = 0.13;
    return { group, texture };
  }

  window.Studio.machineParts = {
    createBody, createFaceplate, createBackPanel, createUnderside, createSpeaker, createStationKey, createScreen,
  };
})();
