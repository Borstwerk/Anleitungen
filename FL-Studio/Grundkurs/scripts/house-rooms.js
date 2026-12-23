/*
 * Die Bewohner der fünf Zimmer. Jedes Zimmer baut seinen Inhalt mit dem Nullpunkt mitten auf dem Boden, vorn ist +z.
 * Ein Zimmer liefert { group, targets, show(song, open), hit(sounds, place), move(dt, scene) }, alles bis auf `group` freiwillig.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { createMaterial, createSolid, createPrint, printText, orientPrint, COLORS } = Studio.kit;
  const { block, box, ball, egg, rod, disc, createEyes, wire, pivot, FRONT, RIGHT, DOWN } = Studio.shapes;
  const { STEPS_PER_BAR, CLIPS, SONG_STEPS, MELODY_STEPS, tracks, drums, kits } = Studio.houseSong;
  const { MELODY_NOTES } = Studio.theory;

  const BACK = -1.65; // Rückwand
  const WHITE = '#fff6e3';
  const DECAY = 7;
  const lerp = THREE.MathUtils.lerp;

  const assemble = (...parts) => {
    const group = new THREE.Group();
    group.add(...parts);
    return group;
  };

  /** Ausschlag, der bei jedem Schlag auf 1 springt und von selbst zurückgeht. */
  function createPulse() {
    let value = 0;
    return {
      hit() { value = 1; },
      update(dt) { value *= Math.exp(-DECAY * dt); return value; },
    };
  }

  const createMouth = (width, position) => egg([width, 0.05, 0.04], createMaterial(COLORS.darkInk), position);

  /* ---------- Browser: Regal voller Gläser ---------- */

  const JAR_COLORS = { club: '#ee6a34', street: '#8d5aa8', cloud: '#8fbcd6' };

  function createJar(radius, height, color, position) {
    const glass = createMaterial('#ffffff', { roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.28 });
    const shell = rod(radius, height, glass, { y: height / 2 });
    shell.castShadow = false;
    const jar = assemble(
      rod(radius * 0.86, height * 0.72, createMaterial(color), { y: height * 0.4 }), shell,
      rod(radius * 0.8, height * 0.16, createMaterial(COLORS.play), { y: height * 1.06 }),
    );
    jar.position.set(position.x, position.y, position.z);
    return jar;
  }

  function createBrowserRoom({ width, height }) {
    const wood = createMaterial('#a9672f', { roughness: 0.7 });
    const shelves = [height * 0.52, height * 0.78].map((y) => block(width, 0.09, 0.6, wood, { y, z: BACK + 0.35 }, 0.03));
    const small = shelves.flatMap((_, row) => Array.from({ length: 5 }, (__, column) => createJar(
      0.17, 0.36, ['#a9d6bf', '#efa3a6', '#e9ab22', '#8fbcd6', '#ee6a34', '#8d7384'][(row * 2 + column) % 6],
      { x: ((column - 2) / 5) * (width - 0.3), y: height * [0.52, 0.78][row], z: BACK + 0.36 },
    )));
    const counter = block(width, 0.5, 0.9, createMaterial('#5b3a22', { roughness: 0.6 }), { y: 0.5, z: -0.3 }, 0.05);
    const jars = Object.keys(kits).map((name, index) => {
      const jar = createJar(0.36, 0.86, JAR_COLORS[name], { x: ((index - 1) / 3) * (width - 0.2), y: 0.5, z: -0.2 });
      const face = assemble(...createEyes(0.1, [[-0.13, 0.5, 0.34], [0.13, 0.5, 0.34]]), createMouth(0.07, { y: 0.3, z: 0.36 }));
      jar.add(face);
      jar.traverse((node) => { node.userData = { action: 'kit', name, gesture: 'tap' }; });
      return { name, jar, face, x: jar.position.x, pulse: createPulse(), lift: 0 };
    });
    let selected = null;
    return {
      group: assemble(...shelves, ...small, counter, ...jars.map(({ jar }) => jar)),
      targets: jars.flatMap(({ jar }) => jar.children.filter((node) => node.isMesh)),
      show({ kit }) { selected = kit; },
      hit(sounds, place) { if (sounds.length && place % 4 === 0) jars.find(({ name }) => name === selected).pulse.hit(); },
      move(dt, { ease }) {
        jars.forEach((entry) => {
          const isSelected = entry.name === selected;
          entry.lift = ease(entry.lift, isSelected ? 1 : 0, 9, dt);
          const bounce = entry.pulse.update(dt);
          entry.jar.position.y = 0.5 + bounce * 0.16;
          entry.jar.scale.setScalar(0.82 + entry.lift * 0.24);
          entry.face.visible = entry.lift > 0.5; // nur das ausgesuchte Glas ist wach
        });
      },
    };
  }

  /* ---------- Channel Rack: drei Trommler vor der Lichterwand ---------- */

  const LAMP = { off: new THREE.Color('#4b3340'), on: new THREE.Color('#ffb52e'), now: new THREE.Color('#ffffff') };

  /** Dickes Ei, das bei jedem Schlag aufstampft. */
  function createKick() {
    const body = assemble(
      egg([0.46, 0.5, 0.42], createMaterial('#d9423f'), { y: 0.62 }), disc(0.28, 0.08, createMaterial(WHITE), { y: 0.52, z: 0.38 }),
      ...createEyes(0.12, [[-0.16, 0.92, 0.3], [0.16, 0.92, 0.3]]),
    );
    const feet = [-0.2, 0.2].map((x) => block(0.28, 0.16, 0.42, createMaterial(COLORS.darkInk), { x, y: 0.17, z: 0.1 }, 0.07));
    return { group: assemble(body, ...feet), move(level) { body.position.y = level * 0.3; body.scale.set(1 + level * 0.06, 1 - level * 0.1, 1); } };
  }

  /** Muschel, die beim Clap zuklappt. */
  function createClap() {
    const shell = createMaterial('#a9d6bf', { roughness: 0.35, side: THREE.DoubleSide });
    const half = () => {
      const mesh = createSolid(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), shell);
      mesh.scale.set(0.46, 0.36, 0.42);
      return mesh;
    };
    const bottom = half();
    bottom.rotation.x = Math.PI;
    bottom.position.y = 0.44;
    const lid = new THREE.Group();
    lid.position.set(0, 0.46, -0.36);
    const top = half();
    top.position.z = 0.36;
    lid.add(top, ...createEyes(0.13, [[-0.17, 0.36, 0.5], [0.17, 0.36, 0.5]]));
    const tongue = egg([0.34, 0.07, 0.3], createMaterial('#efa3a6'), { y: 0.48 });
    return { group: assemble(bottom, tongue, lid), move(level) { lid.rotation.x = -0.75 * (1 - Math.min(level * 1.5, 1)); } };
  }

  /** Zwei Becken mit Augen. */
  function createHat() {
    const brass = createMaterial('#e9ab22', { metalness: 0.45, roughness: 0.3 });
    const cymbal = () => createSolid(new THREE.ConeGeometry(0.44, 0.13, 32), brass);
    const bottom = cymbal();
    bottom.rotation.x = Math.PI;
    bottom.position.y = 0.68;
    const lid = assemble(cymbal(), ball(0.12, brass, { y: 0.08 }), ...createEyes(0.11, [[-0.14, 0.16, 0.16], [0.14, 0.16, 0.16]]));
    const legs = [[-0.24, 0.1], [0.24, 0.1], [0, -0.26]].map(([x, z]) => wire([[0, 0.4, 0], [x, 0, z]], 0.035, createMaterial(COLORS.darkInk)));
    return { group: assemble(bottom, rod(0.04, 0.5, createMaterial(COLORS.darkInk), { y: 0.5 }), ...legs, lid), move(level) { lid.position.y = 0.96 - level * 0.17; } };
  }

  function createRackRoom({ width, height }) {
    const pitch = (width - 0.7) / STEPS_PER_BAR;
    const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(pitch * 0.36, 14, 10), new THREE.MeshBasicMaterial(), drums.length * STEPS_PER_BAR);
    const matrix = new THREE.Matrix4();
    for (let index = 0; index < lamps.count; index++) {
      const row = Math.floor(index / STEPS_PER_BAR);
      const step = index % STEPS_PER_BAR;
      matrix.setPosition((step - 7.5) * pitch, height - 0.38 - row * 0.3, BACK + 0.18);
      lamps.setMatrixAt(index, matrix);
      lamps.setColorAt(index, LAMP.off);
    }
    const players = [createKick(), createClap(), createHat()].map((player, index) => {
      player.group.position.set((index - 1) * width * 0.31, 0, -0.45);
      return { ...player, name: drums[index].name, pulse: createPulse() };
    });
    let steps = null;
    let current = null;

    function paint() {
      for (let index = 0; index < lamps.count; index++) {
        const step = index % STEPS_PER_BAR;
        const isOn = steps[drums[Math.floor(index / STEPS_PER_BAR)].name][step];
        lamps.setColorAt(index, isOn ? (step === current ? LAMP.now : LAMP.on) : LAMP.off);
      }
      lamps.instanceColor.needsUpdate = true;
    }

    return {
      group: assemble(lamps, ...players.map(({ group }) => group)),
      show(song) { steps = song.steps; paint(); },
      hit(sounds, place) {
        players.forEach(({ name, pulse }) => { if (sounds.some(({ part }) => part === name)) pulse.hit(); });
        current = place === null ? null : place % STEPS_PER_BAR;
        paint();
      },
      move(dt) { players.forEach(({ move, pulse }) => move(pulse.update(dt))); },
    };
  }

  /* ---------- Piano Roll: ein Oktopus greift Akkorde ---------- */

  const ARMS = [-0.98, -0.42, 0.42, 0.98];

  function createPianoRoom({ width, height }) {
    const skin = createMaterial('#c6467a', { roughness: 0.4 });
    const head = assemble(
      egg([0.5, 0.56, 0.46], skin, { y: 1.12 }), ...createEyes(0.14, [[-0.19, 1.14, 0.38], [0.19, 1.14, 0.38]]), createMouth(0.1, { y: 0.9, z: 0.44 }),
    );
    const arms = ARMS.map((x) => pivot({ x: x * 0.3, y: 0.86, z: 0 },
      wire([[x * 0.3, 0.86, 0], [x * 0.75, 1.02, 0.3], [x * 0.98, 0.8, 0.62], [x, 0.56, 0.78]], 0.1, skin, { isSmooth: true }), ball(0.13, skin, { x, y: 0.54, z: 0.8 })));
    const octopus = assemble(head, ...arms);
    octopus.position.z = -1.05;

    const keysWidth = width - 0.3;
    const keyboard = block(keysWidth, 0.42, 0.66, createMaterial(WHITE, { roughness: 0.3 }), { y: 0.42, z: -0.28 }, 0.04);
    const keysPrint = createPrint(keysWidth, 0.66, (pen) => {
      const { whites, keys } = Studio.createKeyRange(60, 2);
      const unit = keysWidth / whites;
      pen.fillStyle = COLORS.darkInk;
      for (let key = 1; key < whites; key++) pen.fillRect(-keysWidth / 2 + key * unit - 0.012, -0.33, 0.024, 0.66);
      keys.filter(({ isBlack }) => isBlack).forEach(({ center }) => pen.fillRect(-keysWidth / 2 + (center - 0.3) * unit, -0.33, unit * 0.6, 0.38));
    });
    keysPrint.position.set(0, 0.424, -0.28);

    const roll = createRollWallpaper(width - 0.8, height * 0.5);
    roll.group.position.set(0, height * 0.72, BACK + 0.14);
    const chordPulse = createPulse();
    const melodyPulse = createPulse();
    let arm = 0;
    return {
      group: assemble(octopus, keyboard, keysPrint, roll.group),
      show: (song) => roll.draw(song.melody),
      hit(sounds, place) {
        if (sounds.some(({ track }) => track === 'chords')) chordPulse.hit();
        const melody = sounds.find(({ track }) => track === 'melody');
        if (melody) {
          melodyPulse.hit();
          arm = 3 - Math.floor((MELODY_NOTES.indexOf(melody.notes[0]) / MELODY_NOTES.length) * 4);
        }
        roll.showPlace(place);
      },
      move(dt) {
        const chord = chordPulse.update(dt);
        const melody = melodyPulse.update(dt);
        arms.forEach((node, index) => { node.rotation.x = -0.22 + 0.3 * Math.max(chord * 0.9, index === arm ? melody : 0); });
        head.position.y = chord * 0.08;
        head.rotation.z = (arm - 1.5) * -0.05 * melody;
      },
    };
  }

  /** Die Noten der Melodie als Tapete, davor der Abspielstrich. */
  function createRollWallpaper(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = Math.round((640 * height) / width);
    const pen = canvas.getContext('2d');
    const texture = Studio.kit.canvasTexture(canvas);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture }));
    const line = box(0.05, height, 0.03, createMaterial(COLORS.play, { emissive: COLORS.play, emissiveIntensity: 0.6 }), { z: 0.03 });
    line.visible = false;
    return {
      group: assemble(paper, line),
      draw(melody) {
        const cell = { width: canvas.width / MELODY_STEPS, height: canvas.height / MELODY_NOTES.length };
        pen.fillStyle = '#3a2533';
        pen.fillRect(0, 0, canvas.width, canvas.height);
        pen.fillStyle = '#5b4152';
        for (let column = 0; column < MELODY_STEPS; column += 2) pen.fillRect(column * cell.width, 0, 2, canvas.height);
        for (let row = 1; row < MELODY_NOTES.length; row++) pen.fillRect(0, row * cell.height, canvas.width, 2);
        pen.fillStyle = '#efa3a6';
        melody.forEach((row, column) => { if (row !== null) pen.fillRect(column * cell.width + 2, row * cell.height + 3, cell.width - 3, cell.height - 5); });
        texture.needsUpdate = true;
      },
      showPlace(place) {
        line.visible = place !== null;
        if (place !== null) line.position.x = (((place / 2) % MELODY_STEPS) / MELODY_STEPS - 0.5) * width;
      },
    };
  }

  /* ---------- Playlist: ein Dackel läuft durchs Arrangement ---------- */

  function createDog() {
    const fur = createMaterial('#8a4a25', { roughness: 0.7 });
    const dark = createMaterial('#5c2f17', { roughness: 0.7 });
    const legs = [-0.5, -0.36, 0.36, 0.5].map((x, index) => pivot({ x, y: 0.3, z: index % 2 ? 0.12 : -0.12 },
      rod(0.075, 0.3, dark, { x, y: 0.16, z: index % 2 ? 0.12 : -0.12 })));
    const tail = pivot({ x: -0.66, y: 0.5, z: 0 }, wire([[-0.66, 0.5, 0], [-0.86, 0.66, 0], [-0.98, 0.86, 0]], 0.045, fur, { isSmooth: true }));
    const head = pivot({ x: 0.6, y: 0.55, z: 0 },
      egg([0.25, 0.22, 0.2], fur, { x: 0.78, y: 0.74 }), egg([0.24, 0.11, 0.12], fur, { x: 1.02, y: 0.67 }), ball(0.06, createMaterial(COLORS.darkInk), { x: 1.25, y: 0.7, z: 0 }),
      egg([0.1, 0.22, 0.05], dark, { x: 0.68, y: 0.66, z: 0.2 }), ...createEyes(0.065, [[0.88, 0.84, 0.13]], [0.4, 0, 1]));
    const root = assemble(egg([0.7, 0.23, 0.22], fur, { y: 0.42 }), ...legs, tail, head);
    return {
      root,
      move(phase, isWalking) {
        legs.forEach((leg, index) => { leg.rotation.z = isWalking ? Math.sin(phase * Math.PI + (index % 2 ? 0 : Math.PI)) * 0.5 : 0; });
        tail.rotation.z = isWalking ? Math.sin(phase * Math.PI * 2) * 0.35 : 0;
        head.rotation.z = isWalking ? Math.sin(phase * Math.PI) * 0.06 : 0;
      },
    };
  }

  function createPlaylistRoom({ width, height }) {
    const pitch = (width - 1) / CLIPS;
    const rowPitch = (height - 1.1) / tracks.length;
    const empty = new THREE.Color('#5b4152');
    const slots = tracks.flatMap(({ name, color }, row) => Array.from({ length: CLIPS }, (_, clip) => {
      const mesh = block(pitch - 0.08, rowPitch - 0.07, 0.24, createMaterial(color), {
        x: (clip - (CLIPS - 1) / 2) * pitch, y: height - 0.12 - row * rowPitch, z: BACK + 0.2,
      }, 0.05);
      mesh.userData = { action: 'clip', name: { track: name, clip }, gesture: 'tap' };
      return { mesh, track: name, clip, color: new THREE.Color(color), depth: 1 };
    }));
    const dog = createDog();
    dog.root.position.z = -0.65;
    const left = -width / 2 + 0.95;
    const right = width / 2 - 1.2;
    let clips = null;
    let currentClip = null;
    let x = left;
    return {
      group: assemble(...slots.map(({ mesh }) => mesh), dog.root),
      targets: slots.map(({ mesh }) => mesh),
      show(song) { clips = song.clips; },
      hit(_, place) { currentClip = place === null ? null : Studio.houseSong.clipAt(place); },
      move(dt, { ease, position, isArranged }) {
        slots.forEach((slot) => {
          const isOn = clips[slot.track][slot.clip];
          slot.depth = ease(slot.depth, isOn ? 1 : 0.2, 12, dt);
          slot.mesh.scale.z = slot.depth;
          slot.mesh.material.color.copy(isOn ? slot.color : empty);
          slot.mesh.material.emissive.copy(slot.color);
          slot.mesh.material.emissiveIntensity = isOn && isArranged && slot.clip === currentClip ? 0.55 : 0;
        });
        const isWalking = position !== null && isArranged;
        const target = isWalking ? lerp(left, right, position / SONG_STEPS) : left;
        const isBehind = target < x - 0.05;
        x = ease(x, target, isBehind ? 3 : 14, dt);
        dog.root.position.x = x;
        dog.root.scale.x = isBehind ? -1 : 1; // läuft nach dem letzten Takt an den Anfang zurück
        dog.move((position ?? 0) / 2, isWalking || isBehind);
      },
    };
  }

  /* ---------- Mixer: ein Küchenmixer mit vier Schichten ---------- */

  function createMixerRoom({ width, height }) {
    const table = block(width, 0.4, 1.5, createMaterial('#8fbcd6', { roughness: 0.5 }), { y: 0.4, z: -0.8 }, 0.05);
    const metal = createMaterial('#f0e2c4', { roughness: 0.3, clearcoat: 0.8 });
    const foot = assemble(
      createSolid(new THREE.CylinderGeometry(0.46, 0.66, 0.62, 32), metal, { y: 0.71 }), disc(0.13, 0.1, createMaterial('#d9423f'), { y: 0.58, z: 0.62 }),
      ...createEyes(0.12, [[-0.2, 0.84, 0.47], [0.2, 0.84, 0.47]]),
    );
    const cup = { radius: 0.55, y: 1.05, height: height - 1.62 };
    const glass = createSolid(new THREE.CylinderGeometry(cup.radius + 0.1, cup.radius, cup.height, 32, 1, true),
      createMaterial('#ffffff', { roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }), { y: cup.y + cup.height / 2 });
    glass.castShadow = false;
    const layers = tracks.map(({ name, color }) => {
      const mesh = createSolid(new THREE.CylinderGeometry(cup.radius - 0.03, cup.radius - 0.05, 1, 32), createMaterial(color, { emissive: color, emissiveIntensity: 0 }));
      return { name, mesh, height: 0.2, pulse: createPulse() };
    });
    const lid = assemble(rod(cup.radius + 0.13, 0.12, createMaterial('#d9423f'), {}), rod(0.16, 0.14, createMaterial('#d9423f'), { y: 0.12 }));
    const splashes = Array.from({ length: 6 }, (_, index) => ball(0.08, createMaterial(tracks[index % 4].color), { y: cup.y + cup.height }));
    const mixer = assemble(foot, glass, ...layers.map(({ mesh }) => mesh), lid, ...splashes);
    mixer.position.set(0, 0, -0.75);
    let levels = null;
    let spill = 0; // 1, sobald der Mix übersteuert
    let clock = 0;
    return {
      group: assemble(table, mixer),
      show(song) { levels = song.levels; },
      hit(sounds) { layers.forEach(({ name, pulse }) => { if (sounds.some(({ track }) => track === name)) pulse.hit(); }); },
      move(dt, { ease, isClipping, isPlaying }) {
        clock += dt;
        spill = isClipping ? 1 : spill * Math.exp(-2.4 * dt);
        let y = cup.y;
        layers.forEach((layer) => {
          const share = (levels[layer.name] / 100) * (cup.height / tracks.length) * 0.98;
          layer.height = ease(layer.height, Math.max(share, 0.01), 12, dt);
          const pulse = layer.pulse.update(dt);
          layer.mesh.scale.set(1, layer.height, 1);
          layer.mesh.position.y = y + layer.height / 2;
          layer.mesh.material.emissiveIntensity = pulse * 0.45;
          y += layer.height;
        });
        const shake = isPlaying ? Math.sin(clock * 45) * 0.012 : 0;
        mixer.position.x = shake * (1 + spill * 3);
        lid.position.y = cup.y + cup.height + 0.06 + Math.abs(Math.sin(clock * 11)) * spill * 0.2;
        lid.rotation.z = Math.sin(clock * 17) * spill * 0.2;
        splashes.forEach((drop, index) => {
          const phase = (clock * 1.8 + index / splashes.length) % 1;
          const angle = index * 2.4;
          drop.visible = spill > 0.15;
          drop.position.set(Math.cos(angle) * (0.5 + phase * 0.4), cup.y + cup.height + Math.sin(phase * Math.PI) * 0.34 - phase * 0.3, Math.sin(angle) * (0.4 + phase * 0.3));
        });
      },
    };
  }

  /* ---------- Hülle ---------- */

  const BUILDERS = { browser: createBrowserRoom, rack: createRackRoom, piano: createPianoRoom, playlist: createPlaylistRoom, mixer: createMixerRoom };
  const WALLPAPER = { browser: '#e8d3a2', rack: '#7a3b4d', piano: '#f0c9a0', playlist: '#cfe3d2', mixer: '#f3dfb4' };

  /** Zimmer samt Wänden, Boden und Licht. `front` und `back` sind z-Werte im Haus. */
  function createRoom(room, { x, y, width, height }, { front, back }) {
    const depth = front - back;
    const paper = createMaterial(WALLPAPER[room.name], { roughness: 0.9, clearcoat: 0, emissive: WALLPAPER[room.name], emissiveIntensity: 0.3 });
    const floor = createMaterial('#a9672f', { roughness: 0.7 });
    const content = BUILDERS[room.name]({ width, height });
    content.group.position.z = front;
    const walls = [
      box(width + 0.3, height + 0.3, 0.1, paper, { y: height / 2, z: back + 0.05 }),
      ...[-1, 1].map((side) => box(0.1, height + 0.3, depth, paper, { x: side * (width / 2 + 0.08), y: height / 2, z: back + depth / 2 })),
      box(width + 0.3, 0.1, depth, floor, { y: -0.05, z: back + depth / 2 }), box(width + 0.3, 0.1, depth, paper, { y: height + 0.05, z: back + depth / 2 }),
    ];
    const group = assemble(...walls, content.group);
    group.position.set(x + width / 2, y, 0);
    // Die Wände schließen das Fenster, damit auch ein Klick ins Zimmer den Rollladen bewegt.
    walls.forEach((wall) => { wall.userData = { action: 'window', name: room.name, gesture: 'tap' }; });
    return { ...content, name: room.name, root: group, targets: [...walls, ...(content.targets ?? [])] };
  }

  Studio.createHouseRoom = createRoom;
})();
