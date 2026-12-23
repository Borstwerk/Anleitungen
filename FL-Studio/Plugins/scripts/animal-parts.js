/*
 * Die Tiere auf den Pedalen, aus Kugeln, Kegeln und Platten. Sie schauen nach vorn und stehen bei y = 0.
 * Jedes liefert { group, eyes, move(state) }. `state`: { level, amount, awake, clock, beat }, alle außer `clock` von 0 bis 1.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { createMaterial, createSolid } = Studio.kit;
  const { ball, egg, createEyes, rod, disc, block, plate, polygon, pivot } = Studio.shapes;

  const INK = '#2b1a26';
  const BONE = '#fff6e3';

  /** Kegel, dessen Spitze in die angegebene Richtung zeigt. Der Fuß liegt an der Position. */
  function spike(radius, length, surface, position, direction) {
    const mesh = createSolid(new THREE.ConeGeometry(radius, length, 14).translate(0, length / 2, 0), surface, position);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...direction).normalize());
    return mesh;
  }

  const assemble = (...parts) => { const group = new THREE.Group(); group.add(...parts); return group; };

  /* ---------- Igel: Verzerrung ---------- */

  function createHedgehog() {
    const fur = createMaterial('#8a5a3c', { roughness: 0.8, clearcoat: 0 });
    const face = createMaterial('#f2cfa0');
    const needle = createMaterial('#4a2a1c', { roughness: 0.4 });
    const quills = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < 90; i++) {
      const up = 1 - (i / 89) * 1.25;
      const ring = Math.sqrt(Math.max(0, 1 - up * up));
      const direction = [Math.cos(i * golden) * ring, up, Math.sin(i * golden) * ring];
      if (direction[1] < -0.2 || (direction[2] > 0.5 && direction[1] < 0.72)) continue; // Bauch und Gesicht bleiben frei
      quills.push(spike(0.075, 0.62, needle, { x: direction[0] * 0.78, y: 0.72 + direction[1] * 0.68, z: direction[2] * 0.7 - 0.1 }, direction));
    }
    const eyes = createEyes(0.13, [[-0.27, 0.98, 0.66], [0.27, 0.98, 0.66]]);
    const feet = [-0.38, 0.38].map((x) => egg([0.2, 0.1, 0.28], face, { x, y: 0.1, z: 0.6 }));
    const group = assemble(
      egg([0.88, 0.76, 0.82], fur, { y: 0.74, z: -0.1 }), egg([0.52, 0.46, 0.42], face, { y: 0.72, z: 0.5 }),
      ball(0.11, createMaterial(INK, { roughness: 0.2, clearcoat: 1 }), { y: 0.74, z: 0.97 }), ...feet, ...eyes, ...quills,
    );
    return {
      group, eyes,
      /** Je lauter und je stärker verzerrt, desto weiter stellen sich die Stacheln auf. */
      move({ level, amount, awake }) {
        const length = 0.45 + awake * (0.35 + amount * 0.45 + level * (0.3 + amount));
        quills.forEach((quill, index) => { quill.scale.set(1, length * (0.85 + 0.3 * ((index * 7) % 5) / 4), 1); });
      },
    };
  }

  /* ---------- Wal: Filter ---------- */

  function createWhale() {
    const skin = createMaterial('#4f86b5', { roughness: 0.3, clearcoat: 0.8 });
    const belly = createMaterial('#dbe9ee', { roughness: 0.4 });
    const upper = egg([1, 0.66, 0.72], skin, { y: 0.92 });
    const jawBone = egg([0.8, 0.36, 0.64], belly, { x: 0.12, y: 0.62 });
    const jaw = pivot({ x: -0.6, y: 0.7, z: 0 }, jawBone);
    const baleen = Array.from({ length: 9 }, (_, index) => {
      const angle = -1.25 + (index / 8) * 2.5;
      return rod(0.035, 0.42, belly, { x: 0.12 + Math.cos(angle) * 0.72, y: 0.7, z: Math.sin(angle) * 0.56 });
    });
    const tail = pivot({ x: -0.8, y: 0.95, z: 0 },
      egg([0.5, 0.2, 0.2], skin, { x: -1.02, y: 1.12 }),
      egg([0.17, 0.1, 0.36], skin, { x: -1.3, y: 1.42, z: 0.24 }), egg([0.17, 0.1, 0.36], skin, { x: -1.3, y: 1.42, z: -0.24 }));
    tail.children[0].rotation.z = -0.7;
    const water = new THREE.MeshPhysicalMaterial({ color: '#d8f1fa', roughness: 0.08, transparent: true, opacity: 0.85 });
    const drops = Array.from({ length: 16 }, () => { const drop = ball(0.07, water, {}); drop.castShadow = false; return drop; });
    const eyes = createEyes(0.15, [[0.34, 1.14, 0.55], [0.34, 1.14, -0.55]], [0.45, 0.2, 0.85]);
    const fin = egg([0.3, 0.07, 0.24], skin, { x: -0.1, y: 0.5, z: 0.72 });
    fin.rotation.x = 0.5;
    const group = assemble(upper, jaw, tail, fin, ...baleen, ...drops, ...eyes);
    group.rotation.set(0, -0.75, 0.3); // zeigt das Maul schräg nach vorn und oben
    group.position.set(0.08, 0.14, 0.1);
    return {
      group, eyes,
      /** Das Maul steht so weit offen wie das Filter, die Fontäne folgt der Lautstärke. */
      move({ level, amount, awake, clock }) {
        jaw.rotation.z = -awake * (0.08 + amount * 0.5);
        tail.rotation.z = Math.sin(clock * 2) * 0.12 * awake;
        const height = awake * level * 1.15;
        drops.forEach((drop, index) => {
          const age = (clock * 1.3 + index / drops.length) % 1;
          const angle = index * 2.4;
          drop.visible = height > 0.06;
          drop.position.set(0.05 + Math.cos(angle) * age * 0.42, 1.55 + Math.sin(age * Math.PI) * height, Math.sin(angle) * age * 0.42);
        });
      },
    };
  }

  /* ---------- Frösche: Chorus ---------- */

  function createFrog({ x, z, scale }) {
    const skin = createMaterial('#5aa06f', { roughness: 0.35, clearcoat: 0.7 });
    const throat = egg([0.3, 0.2, 0.22], createMaterial('#f4e3a1', { roughness: 0.3 }), { y: 0.3, z: 0.24 });
    const eyes = createEyes(0.13, [[-0.21, 0.78, 0.12], [0.21, 0.78, 0.12]]);
    const mouth = createSolid(new THREE.TorusGeometry(0.24, 0.022, 8, 24, Math.PI), createMaterial(INK), { y: 0.52, z: 0.36 });
    mouth.rotation.z = Math.PI;
    const legs = [-1, 1].flatMap((side) => [
      egg([0.17, 0.2, 0.28], skin, { x: side * 0.4, y: 0.2, z: -0.02 }), egg([0.15, 0.05, 0.18], skin, { x: side * 0.42, y: 0.05, z: 0.26 }),
    ]);
    const body = assemble(egg([0.4, 0.38, 0.38], skin, { y: 0.4 }), throat, mouth, ...eyes, ...legs);
    body.position.set(x, 0, z);
    body.scale.setScalar(scale);
    return { body, throat, eyes };
  }

  function createFrogs() {
    const frogs = [{ x: -0.68, z: 0.12, scale: 0.86 }, { x: 0, z: -0.28, scale: 1.22 }, { x: 0.68, z: 0.12, scale: 0.86 }].map(createFrog);
    return {
      group: assemble(...frogs.map(({ body }) => body)), eyes: frogs.flatMap(({ eyes }) => eyes),
      /** Alle drei singen, aber keiner genau gleichzeitig. */
      move({ level, amount, awake, clock }) {
        frogs.forEach(({ body, throat }, index) => {
          const lag = index * 1.9;
          const puff = 1 + awake * level * (1.1 + 0.4 * Math.sin(clock * 5 + lag));
          throat.scale.set(0.3 * puff, 0.2 * puff, 0.22 * puff);
          body.rotation.z = awake * Math.sin(clock * 2.4 + lag) * (0.04 + amount * 0.16);
        });
      },
    };
  }

  /* ---------- Specht: Stottern ---------- */

  function createWoodpecker() {
    const bark = createMaterial('#8b5d3b', { roughness: 0.95, clearcoat: 0 });
    const wood = createMaterial('#e8c48d', { roughness: 0.9, clearcoat: 0 });
    const black = createMaterial('#33222d');
    const red = createMaterial('#d9423f');
    const belly = createMaterial('#f6ecd6');
    const trunk = createSolid(new THREE.CylinderGeometry(0.33, 0.4, 2.1, 20), bark, { x: -0.68, y: 1.05, z: -0.1 });
    const rings = disc(0.3, 0.02, wood, { x: -0.68, y: 2.11, z: -0.1 });
    rings.rotation.x = 0;
    const hole = egg([0.1, 0.13, 0.13], createMaterial('#4a2f1d'), { x: -0.34, y: 1.63, z: -0.02 });
    const head = pivot({ x: 0.42, y: 1.35, z: 0 },
      ball(0.3, black, { x: 0.36, y: 1.62, z: 0 }), egg([0.2, 0.17, 0.24], belly, { x: 0.26, y: 1.55, z: 0.12 }),
      ...[0, 1, 2].map((index) => spike(0.12, 0.42, red, { x: 0.4 + index * 0.1, y: 1.8 - index * 0.06, z: 0 }, [0.55 + index * 0.3, 1, 0])),
      spike(0.085, 0.5, createMaterial('#e9ab22'), { x: 0.12, y: 1.62, z: 0 }, [-1, 0, 0]));
    const eyes = createEyes(0.09, [[-0.12, 0.3, 0.25]], [-0.5, 0, 0.85]);
    head.add(...eyes);
    const body = egg([0.33, 0.56, 0.34], black, { x: 0.45, y: 0.92 });
    body.rotation.z = -0.18;
    const chest = egg([0.24, 0.44, 0.27], belly, { x: 0.35, y: 0.92, z: 0.09 });
    chest.rotation.z = -0.18;
    const wing = egg([0.2, 0.42, 0.08], red, { x: 0.55, y: 0.9, z: 0.3 });
    wing.rotation.z = -0.25;
    const tail = block(0.18, 0.55, 0.26, black, { x: 0.62, y: 0.55 }, 0.06);
    tail.rotation.z = 0.35;
    const claws = block(0.62, 0.09, 0.12, createMaterial('#e9ab22'), { x: 0.04, y: 0.62 }, 0.04);
    return {
      group: assemble(trunk, rings, hole, head, body, chest, wing, tail, claws), eyes,
      /** `beat` läuft während eines Stücks von 0 bis 1: Am Anfang trifft der Schnabel den Stamm. */
      move({ level, awake, beat }) {
        const isPecking = awake > 0.5 && level > 0.04 && beat !== null;
        head.rotation.z = isPecking ? 0.2 - 0.42 * Math.sin(Math.min(beat * 1.15, 1) * Math.PI) : -0.12;
      },
    };
  }

  /* ---------- Papageien: Echo ---------- */

  function createParrot({ x, z, scale }) {
    const green = createMaterial('#4d9a57', { roughness: 0.4 });
    const beak = createMaterial('#f3bd2e', { roughness: 0.3, clearcoat: 0.8 });
    const upperBeak = pivot({ x: 0, y: 1.32, z: 0.25 }, spike(0.15, 0.36, beak, { y: 1.36, z: 0.24 }, [0, -0.55, 1]));
    const lowerBeak = pivot({ x: 0, y: 1.22, z: 0.22 }, spike(0.1, 0.2, beak, { y: 1.2, z: 0.24 }, [0, -0.4, 1]));
    const head = pivot({ x: 0, y: 1.1, z: 0 },
      ball(0.33, createMaterial('#e0574a'), { y: 1.3 }), upperBeak, lowerBeak,
      ...[-1, 0, 1].map((side) => spike(0.07, 0.34, createMaterial('#e9ab22'), { x: side * 0.08, y: 1.56, z: -0.04 }, [side * 0.3, 1, -0.5])));
    const eyes = createEyes(0.1, [[-0.19, 0.27, 0.23], [0.19, 0.27, 0.23]], [0, 0, 1]);
    head.add(...eyes);
    const wings = [-1, 1].map((side) => {
      const wing = pivot({ x: side * 0.32, y: 1, z: 0 }, egg([0.09, 0.4, 0.24], createMaterial('#3f5fa8'), { x: side * 0.37, y: 0.68, z: -0.02 }));
      return { wing, side };
    });
    const body = assemble(egg([0.36, 0.52, 0.34], green, { y: 0.66 }), egg([0.25, 0.4, 0.12], createMaterial('#f3bd2e'), { y: 0.62, z: 0.26 }),
      head, ...wings.map(({ wing }) => wing), ...[-0.14, 0.14].map((foot) => egg([0.1, 0.06, 0.16], beak, { x: foot, y: 0.07, z: 0.22 })));
    body.position.set(x, 0, z);
    body.scale.setScalar(scale);
    return {
      body, eyes,
      speak(opening) {
        upperBeak.rotation.x = -opening * 0.5;
        lowerBeak.rotation.x = opening * 0.55;
        head.rotation.x = -opening * 0.16;
        wings.forEach(({ wing, side }) => { wing.rotation.z = side * opening * 0.5; });
      },
    };
  }

  const MEMORY = 1.2; // Sekunden, die sich die Papageien merken

  function createParrots() {
    const parrots = [{ x: -0.62, z: 0, scale: 1.12 }, { x: 0.2, z: 0.08, scale: 0.8 }, { x: 0.78, z: 0.16, scale: 0.55 }].map(createParrot);
    const heard = [];
    return {
      group: assemble(...parrots.map(({ body }) => body)), eyes: parrots.flatMap(({ eyes }) => eyes),
      /** Der große spricht sofort, die kleinen sprechen dasselbe später und leiser. */
      move({ level, amount, awake, clock }) {
        heard.push({ clock, level });
        while (heard[0].clock < clock - MEMORY) heard.shift();
        parrots.forEach(({ speak }, index) => {
          const past = heard.findLast((entry) => entry.clock <= clock - index * 0.47)?.level ?? 0;
          speak(awake * Math.min(1, past * 1.6) * (0.35 + 0.65 * amount) ** index);
        });
      },
    };
  }

  /* ---------- Fledermaus: Hall ---------- */

  function createBat() {
    const stone = createMaterial('#8d7a9c', { roughness: 0.95, clearcoat: 0 });
    const outline = new THREE.Shape();
    outline.moveTo(-1.02, 0);
    outline.lineTo(-1.02, 1.3).absarc(0, 1.3, 1.02, Math.PI, 0, true).lineTo(1.02, 0);
    outline.lineTo(0.76, 0).lineTo(0.76, 1.24).absarc(0, 1.24, 0.76, 0, Math.PI, false).lineTo(-0.76, 0);
    const cave = [0, 1].map((index) => plate(outline, 0.32, stone, { z: 0.16 - index * 0.36 }));
    cave[1].scale.set(0.93, 0.95, 1);
    const back = plate(polygon([-0.8, 0], [0.8, 0], [0.8, 1.3], [0.45, 1.85], [-0.45, 1.85], [-0.8, 1.3]), 0.1, createMaterial('#2f2138', { roughness: 1, clearcoat: 0 }), { z: -0.5 });
    const fur = createMaterial('#5b4468', { roughness: 0.75, clearcoat: 0.1 });
    const skin = createMaterial('#c98ba0');
    const eyes = createEyes(0.09, [[-0.12, 1.0, 0.44], [0.12, 1.0, 0.44]]);
    const wings = [-1, 1].map((side) => {
      const web = plate(polygon([0, 0.28], [side * 0.62, 0.36], [side * 0.7, -0.1], [side * 0.5, 0.02], [side * 0.36, -0.22], [side * 0.18, -0.06], [0, -0.26]), 0.07, skin, {});
      const wing = new THREE.Group();
      wing.position.set(side * 0.16, 1.38, 0.24);
      wing.add(web);
      return { wing, side };
    });
    const bat = assemble(
      egg([0.24, 0.34, 0.22], fur, { y: 1.42, z: 0.24 }), ball(0.23, fur, { y: 1.03, z: 0.28 }),
      ...[-0.13, 0.13].map((x) => spike(0.09, 0.26, skin, { x, y: 0.88, z: 0.26 }, [x * 2, -1, 0])),
      ...[-0.08, 0.08].map((x) => rod(0.03, 0.34, fur, { x, y: 1.84, z: 0.2 })), ...wings.map(({ wing }) => wing), ...eyes);
    // Ringe, die aus der Höhle kommen wie der Nachhall
    const rings = Array.from({ length: 4 }, () => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.028, 8, 40), new THREE.MeshBasicMaterial({ color: BONE, transparent: true, opacity: 0 }));
      ring.position.y = 1.15;
      return ring;
    });
    let ringing = 0;
    return {
      group: assemble(...cave, back, bat, ...rings), eyes,
      move({ level, amount, awake, clock }) {
        ringing = Math.max(ringing * 0.985, level * awake); // klingt nach, auch wenn es schon still ist
        wings.forEach(({ wing, side }) => {
          wing.scale.x = 0.32 + awake * (0.3 + 0.38 * amount);
          wing.rotation.y = side * awake * Math.sin(clock * 7) * level * 0.7;
        });
        bat.rotation.z = Math.sin(clock * 1.6) * 0.07 * awake;
        rings.forEach((ring, index) => {
          const age = (clock * 0.55 + index / rings.length) % 1;
          ring.position.z = 0.4 + age * 1.5;
          ring.scale.setScalar(0.65 + age * 0.75);
          ring.material.opacity = Math.sin(age * Math.PI) * ringing * (0.25 + amount * 0.6);
        });
      },
    };
  }

  const FACTORIES = {
    distortion: createHedgehog, filter: createWhale, chorus: createFrogs, stutter: createWoodpecker, delay: createParrots, reverb: createBat,
  };

  /** @param {string} name Name eines Pedals */
  Studio.createAnimal = (name) => {
    const animal = FACTORIES[name]();
    return {
      ...animal,
      /** Wer schläft, sackt zusammen und macht die Augen zu. */
      setAwake(awake) {
        animal.group.scale.set(0.94 + 0.06 * awake, 0.8 + 0.2 * awake, 0.94 + 0.06 * awake);
        animal.eyes.forEach((eye) => { eye.scale.y = 0.1 + 0.9 * awake; });
      },
    };
  };
})();
