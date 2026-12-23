/* Bauteile der Waschanlage: Laufband, schmutziges Gebiss, sechs Waschstationen und der Papierstreifen. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, shapes, washSteps, waveform } = Studio;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, createKey, canvasTexture } = kit;
  const { block, box, ball, rod, disc, plate, polygon, label } = shapes;

  const BODY_COLOR = '#3f5fa8';
  const BELT_TOP = 0.3;
  const MUD = '#7a4a24';
  const DIRTY_TOOTH = new THREE.Color('#b39a5e');
  const CLEAN_TOOTH = new THREE.Color('#fff6e3');
  const STEEL = { metalness: 0.65, roughness: 0.28 };
  const HEAD_HEIGHT = 3.45; // Unterkante der Ausleger

  const createSteel = () => createMaterial('#d9d3c6', STEEL);

  /** `stops` sind die Haltestellen, `echoes` die Plätze der beiden Nachsänger. */
  function createLayout(isPortrait) {
    if (isPortrait) {
      const rows = [{ z: -5.4, from: 0, to: 3 }, { z: -1, from: 4, to: 6 }];
      return {
        isPortrait, width: 11.6, back: -7.6, front: 8.2, keySize: 1.55, singerScale: 0.98, belts: rows.map(({ z }) => ({ x: 0, z, width: 11 })),
        stops: rows.flatMap(({ z, from, to }) => Array.from({ length: to - from + 1 }, (_, index) => ({ x: -4.1 + index * 2.6, z }))),
        echoes: [{ x: 3.3, z: -1, scale: 0.52 }, { x: 4.6, z: -1, scale: 0.36 }],
        strip: { x: 0, z: 2.35, width: 10.6, depth: 1.7 },
        keys: washSteps.map((_, index) => ({ x: -4.05 + (index % 4) * 2.7, z: index < 4 ? 4.6 : 6.9 })), play: { x: 4.05, z: 6.9 },
      };
    }
    const stops = washSteps.map((_, index) => ({ x: -7.25 + index * 2.08, z: -1.45 }));
    return {
      isPortrait, width: 17.6, back: -3.3, front: 3.7, keySize: 1.25, singerScale: 0.84, belts: [{ x: 0, z: -1.45, width: 16.9 }], stops,
      echoes: [{ x: 6.75, z: -1.45, scale: 0.5 }, { x: 7.85, z: -1.45, scale: 0.34 }],
      strip: { x: 0, z: 0.75, width: 16.6, depth: 1.35 },
      keys: stops.map(({ x }) => ({ x, z: 2.45 })), play: { x: 7.3, z: 2.45 },
    };
  }

  /* ---------- Gehäuse ---------- */

  function createCase({ width, front, back }) {
    const depth = front - back;
    const middle = (front + back) / 2;
    const group = new THREE.Group();
    group.add(
      createSolid(roundedBox(width, 1.2, depth, 0.5, 0.14), createMaterial(BODY_COLOR), { z: middle }),
      createSolid(roundedBox(width - 0.5, 0.35, depth - 0.5, 0.4, 0.05), createMaterial(COLORS.base, { roughness: 0.9 }), { y: -1.15, z: middle }),
    );
    return group;
  }

  function createCasePrint({ width, front, back, keys, play, keySize }) {
    const middle = (front + back) / 2;
    const print = createPrint(width, front - back, (pen) => {
      pen.fillStyle = COLORS.ink;
      const caption = (text, { x, z }, indent) => printText(pen, text, x - keySize / 2 + indent, z - middle + keySize / 2 + 0.42, 0.33, { weight: 700, maxWidth: 1.55 });
      washSteps.forEach((step, index) => caption(step.label, keys[index], 0.28)); // links davon sitzt die Lampe
      caption('Start', play, 0.1);
    });
    print.position.set(0, 0.004, middle);
    return print;
  }

  const createBackPrint = ({ width, back }) => kit.createBackPrint(width, back, 'Gesang', 'Vollwaschgang. Mund bitte offen lassen.');

  function createUnderside({ width, front, back }) {
    const nameplate = kit.createNameplate(Math.min(6.4, width - 2), 'Waschanlage 10', ['Für Stimmen aller Größen.', 'Hall nicht nachfüllen, er reicht ewig.']);
    nameplate.position.set(0, -1.504, (front + back) / 2);
    return nameplate;
  }

  /* ---------- Laufband ---------- */

  function createBelt({ x, z, width }) {
    const depth = 1.75;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 32;
    const pen = canvas.getContext('2d');
    pen.fillStyle = '#4b3a45';
    pen.fillRect(0, 0, 64, 32);
    pen.fillStyle = '#5d4a56';
    pen.fillRect(0, 0, 10, 32);
    const texture = canvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.x = width / 0.55;
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 }));
    surface.position.set(x, BELT_TOP, z);
    surface.receiveShadow = true;
    const group = new THREE.Group();
    group.add(
      block(width, BELT_TOP - 0.01, depth, createMaterial(COLORS.base, { roughness: 0.8 }), { x, y: BELT_TOP - 0.01, z }, 0.14), surface,
      ...[-1, 1].map((side) => block(width + 0.1, BELT_TOP + 0.08, 0.13, createSteel(), { x, y: BELT_TOP + 0.08, z: z + side * (depth / 2 + 0.05) }, 0.05)),
    );
    return { group, scroll(distance) { texture.offset.x = -distance / 0.55; } };
  }

  /* ---------- Gebiss ---------- */

  /** Gebiss mit Schlamm an den Füßen, Belag auf den Zähnen und Stacheln, die beim S pieksen. */
  function createSinger(scale) {
    const dentures = Studio.createDentures();
    const carrier = new THREE.Group();
    dentures.group.position.x = 0.62; // Körpermitte statt Mund über der Haltestelle
    dentures.touchable.forEach((mesh) => { mesh.userData = { action: 'carry', gesture: 'dial' }; });
    carrier.add(dentures.group);

    const mudSurface = createMaterial(MUD, { roughness: 0.75, clearcoat: 0.25 });
    const mud = [
      [-0.55, 0.16, 0.92, 0.46], [0.1, 0.12, 0.98, 0.4], [0.72, 0.14, 0.7, 0.42], [0.98, 0.1, 0, 0.36], [0.6, 0.12, -0.8, 0.4], [-0.5, 0.16, -0.9, 0.46],
      [-0.2, 0.52, 0.96, 0.2], [0.5, 0.48, 0.82, 0.17], [-0.85, 0.58, 0.9, 0.19],
    ].map(([x, y, z, radius]) => {
      const lump = ball(radius, mudSurface, { x, y, z });
      lump.scale.y = 0.72;
      carrier.add(lump);
      return lump;
    });

    const spikeSurface = createMaterial('#d3311b', { roughness: 0.35 });
    const spikes = [-1.15, -0.6, -0.12, 0.36, 0.85].map((angle) => {
      const { x, z } = dentures.toothPoint(angle, 1);
      const spike = createSolid(new THREE.ConeGeometry(0.13, 0.62, 14).translate(0, 0.31, 0).rotateZ(-Math.PI / 2), spikeSurface, { x, y: 0.12, z });
      spike.rotation.y = -angle;
      spike.position.sub(dentures.upper.position);
      dentures.upper.add(spike);
      return spike;
    });

    const foamSurface = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.62 });
    const bubbles = Array.from({ length: 22 }, (_, index) => {
      const angle = index * 2.4;
      const height = (index % 6) / 5;
      const bubble = ball(0.15 + 0.13 * ((index * 7) % 5) / 4, foamSurface, {
        x: Math.cos(angle) * (1.25 - height * 0.25), y: 0.2 + height * 2.15, z: Math.sin(angle) * (1.2 - height * 0.3),
      });
      bubble.userData.homeY = bubble.position.y;
      bubble.castShadow = false;
      carrier.add(bubble);
      return bubble;
    });

    return {
      ...dentures, carrier,
      /** Alle Werte von 0 bis 1. */
      setDirt({ mud: amount, film, spikes: sharpness, isStinging }) {
        mud.forEach((lump) => resize(lump, amount, 0.72));
        dentures.enamel.color.copy(CLEAN_TOOTH).lerp(DIRTY_TOOTH, film);
        spikes.forEach((spike) => resize(spike, sharpness * (isStinging ? 1.45 : 0.8)));
      },
      setFoam(amount, clock) {
        bubbles.forEach((bubble, index) => {
          resize(bubble, amount);
          bubble.position.y = bubble.userData.homeY + Math.sin(clock * 1.7 + index) * 0.07;
        });
      },
      place({ x, y = 0, z }, size) {
        carrier.position.set(x, BELT_TOP + y, z);
        carrier.scale.setScalar(scale * size);
      },
    };
  }

  function resize(mesh, amount, flatness = 1) {
    mesh.visible = amount > 0.02;
    mesh.scale.set(amount, amount * flatness, amount);
  }

  /** Kleinere Gebisse, die das Delay darstellen. */
  function createEcho({ x, z, scale }) {
    const dentures = Studio.createDentures();
    dentures.enamel.color.copy(CLEAN_TOOTH);
    dentures.group.position.x = 0.62;
    const carrier = new THREE.Group();
    carrier.add(dentures.group);
    carrier.position.set(x, BELT_TOP, z);
    return { ...dentures, carrier, setAmount(amount) { resize(carrier, amount * scale); } };
  }

  /* ---------- Waschstationen ---------- */

  /** Ausleger von hinten mit Schild. Vorn bleibt der Blick auf das Gebiss frei. */
  function createGantry({ x, z }, { label: name, color }) {
    const surface = createMaterial(color);
    const group = new THREE.Group();
    group.add(
      block(0.4, HEAD_HEIGHT + 0.3, 0.3, surface, { x, y: HEAD_HEIGHT + 0.3, z: z - 1.25 }, 0.1),
      block(1.86, 0.52, 0.3, surface, { x, y: HEAD_HEIGHT + 0.55, z: z + 0.1 }, 0.1),
      block(0.4, 0.3, 1.3, surface, { x, y: HEAD_HEIGHT + 0.3, z: z - 0.6 }, 0.08),
      label(1.8, 0.46, name, COLORS.darkInk, { x, y: HEAD_HEIGHT + 0.29, z: z + 0.256 }),
    );
    return group;
  }

  /*
   * Jedes Werkzeug bewegt sich über `move({ work, clock, isSharp, reduction })`:
   * `work` ist 1, solange das Gebiss davor steht und singt, sonst 0. `reduction` ist die Arbeit des Kompressors in Dezibel.
   */

  function createScraper({ x, z }) {
    const group = new THREE.Group();
    group.add(
      block(0.12, 0.5, 0.86, createMaterial('#ee6a34'), { y: 0.55 }, 0.04), block(0.3, 0.16, 1, createSteel(), { y: 0.7 }, 0.05),
      rod(0.06, HEAD_HEIGHT - 0.6, createSteel(), { y: HEAD_HEIGHT / 2 + 0.35, z: -0.4 }),
    );
    group.position.set(x, BELT_TOP - 0.06, z + 0.3);
    return { group, move({ work, clock }) { group.position.x = x + 0.92 - work * 0.09 * (1 + Math.sin(clock * 7)); } };
  }

  function createBrushes({ x, z }) {
    const group = new THREE.Group();
    const rollers = [['#e0574a', 0.36], ['#f3bd2e', 0.31], ['#8fbcd6', 0.26]].map(([color, radius], index) => {
      const bristles = 16;
      const outline = polygon(...Array.from({ length: bristles * 2 }, (_, point) => {
        const angle = (point / bristles) * Math.PI;
        const reach = point % 2 ? radius : radius * 0.72;
        return [Math.cos(angle) * reach, Math.sin(angle) * reach];
      }));
      const roller = new THREE.Group();
      roller.add(plate(outline, 1.3, createMaterial(color, { roughness: 0.9, clearcoat: 0 }), { z: 0.65 }), disc(0.08, 1.7, createSteel(), {}));
      roller.position.set(x + (index - 1) * 0.62, 0, z);
      group.add(roller);
      return roller;
    });
    let lowered = 0;
    return {
      group,
      move({ work, dt }) {
        lowered += (work - lowered) * Math.min(1, dt * 6);
        rollers.forEach((roller, index) => {
          roller.position.y = HEAD_HEIGHT - 0.42 - lowered * 0.34;
          roller.rotation.z -= work * dt * (7 + index * 3);
        });
      },
    };
  }

  function createShears({ x, z }) {
    const group = new THREE.Group();
    const steel = createSteel();
    const grip = createMaterial('#a9d6bf');
    const blades = [-1, 1].map((side) => {
      const half = new THREE.Group();
      const ring = createSolid(new THREE.TorusGeometry(0.2, 0.065, 10, 28), grip, { x: side * 0.17, y: 0.52, z: side * 0.03 });
      half.add(plate(polygon([-0.1, 0.3], [0.1, 0.3], [0.11, -0.2], [side * -0.09, -0.95], [-0.1, -0.2]), 0.07, steel, { z: side * 0.045 + 0.035 }), ring);
      group.add(half);
      return { half, side };
    });
    group.add(disc(0.08, 0.24, createMaterial(COLORS.play, STEEL), {}));
    group.position.set(x + 0.98, HEAD_HEIGHT - 1.05, z + 0.5);
    let opening = 1;
    return {
      group,
      move({ work, isSharp, dt }) {
        const target = work && isSharp ? 0 : 1;
        opening += (target - opening) * Math.min(1, dt * 26);
        blades.forEach(({ half, side }) => { half.rotation.z = side * (0.06 + opening * 0.3); });
      },
    };
  }

  function createPress({ x, z }) {
    const group = new THREE.Group();
    const piston = new THREE.Group();
    piston.add(rod(0.14, 1.7, createSteel(), { y: 0.85 }), block(1.6, 0.26, 1.45, createMaterial('#8fbcd6'), { y: 0.13 }, 0.12));
    group.add(piston, block(0.7, 0.36, 0.6, createMaterial(COLORS.base), { x: 0, y: HEAD_HEIGHT + 0.9, z: 0 }));
    group.position.set(x, 0, z - 0.1);
    let depth = 0;
    return {
      group,
      move({ work, reduction, dt }) {
        depth += (work * Math.min(reduction / 8, 1) - depth) * Math.min(1, dt * 22);
        piston.position.y = HEAD_HEIGHT - 0.32 - depth * 0.62;
      },
    };
  }

  function createShower({ x, z }) {
    const group = new THREE.Group();
    const steel = createSteel();
    const head = createSolid(new THREE.CylinderGeometry(0.2, 0.62, 0.3, 32), steel, { x, y: HEAD_HEIGHT - 0.2, z });
    const water = new THREE.MeshPhysicalMaterial({ color: '#bfe3f2', roughness: 0.1, transparent: true, opacity: 0.75 });
    const drops = Array.from({ length: 14 }, (_, index) => {
      const drop = createSolid(new THREE.CapsuleGeometry(0.028, 0.16, 4, 8), water, {
        x: x + Math.cos(index * 2.4) * 0.48 * ((index % 3) + 1) / 3, z: z + Math.sin(index * 2.4) * 0.48 * ((index % 3) + 1) / 3,
      });
      drop.castShadow = false;
      return drop;
    });
    group.add(head, rod(0.09, 0.3, steel, { x, y: HEAD_HEIGHT, z }), ...drops);
    return {
      group,
      move({ work, clock }) {
        drops.forEach((drop, index) => {
          drop.visible = work > 0;
          drop.position.y = HEAD_HEIGHT - 0.4 - ((clock * 2.2 + index * 0.37) % 1) * 0.95;
        });
      },
    };
  }

  /** Megafon über der letzten Haltestelle. Die eigentliche Wiederholung zeigen die Nachsänger. */
  function createHorn({ x, z }) {
    const horn = createSolid(new THREE.CylinderGeometry(0.12, 0.46, 0.85, 32, 1, true).rotateZ(Math.PI / 2), createMaterial('#efa3a6', { side: THREE.DoubleSide }), { x: x + 0.35, y: HEAD_HEIGHT - 0.38, z });
    const group = new THREE.Group();
    group.add(horn, rod(0.07, 0.4, createSteel(), { x: x + 0.1, y: HEAD_HEIGHT - 0.1, z }));
    return { group, move({ work, clock }) { horn.scale.setScalar(1 + work * 0.05 * Math.sin(clock * 9)); } };
  }

  const TOOLS = { highpass: createScraper, eq: createBrushes, deesser: createShears, compressor: createPress, reverb: createShower, delay: createHorn };

  /** Eine Waschstation je Effekt, die rohe Aufnahme hat keine. */
  function createWashers({ stops }) {
    return washSteps.map((step, index) => {
      if (!TOOLS[step.name]) return null;
      const washer = TOOLS[step.name](stops[index]);
      const group = new THREE.Group();
      group.add(createGantry(stops[index], step), washer.group);
      return { group, move: washer.move };
    });
  }

  /* ---------- Papierstreifen ---------- */

  /** Schmaler Streifen mit der Wellenform. Ein Reiter zeigt die hörbare Stelle. */
  function createStrip({ strip }) {
    const { x, z, width, depth } = strip;
    const canvas = document.createElement('canvas');
    canvas.width = 1800;
    canvas.height = Math.round((canvas.width * depth) / width);
    const texture = canvasTexture(canvas);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.85 }));
    sheet.receiveShadow = true;
    sheet.position.y = 0.105;
    const rider = new THREE.Group();
    rider.add(box(0.07, 0.1, depth + 0.1, createMaterial('#d3311b'), { y: 0.2 }), block(0.34, 0.26, 0.24, createMaterial('#d3311b'), { y: 0.3, z: depth / 2 + 0.12 }, 0.07));
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.add(block(width + 0.24, 0.1, depth + 0.24, createMaterial(COLORS.body), { y: 0.1 }, 0.1), sheet, rider);
    return {
      group,
      draw(columns) {
        const pen = canvas.getContext('2d');
        pen.fillStyle = '#f6ecd6';
        pen.fillRect(0, 0, canvas.width, canvas.height);
        waveform.drawBars(pen, canvas.width, canvas.height, columns, COLORS.darkInk);
        texture.needsUpdate = true;
      },
      /** @param {number | null} share hörbare Stelle von 0 bis 1 */
      point(share) {
        rider.visible = share !== null;
        rider.position.x = ((share ?? 0) - 0.5) * width;
      },
    };
  }

  /* ---------- Tasten ---------- */

  const createStepKeys = ({ keys, keySize }) => washSteps.map(({ color }, index) => {
    const key = createKey({
      size: keySize, color, hasLamp: true,
      drawCap(pen) {
        pen.fillStyle = COLORS.darkInk;
        printText(pen, String(index), 0, keySize * 0.2, keySize * 0.58, { align: 'center', weight: 850 });
      },
    });
    key.root.position.set(keys[index].x, 0, keys[index].z);
    key.cap.userData = { action: 'step', index, gesture: 'press' };
    return Object.assign(key, { level: 0 });
  });

  Studio.washParts = {
    createLayout, createCase, createCasePrint, createBackPrint, createUnderside, createBelt, createSinger, createEcho, createWashers, createStrip, createStepKeys,
  };
})();
