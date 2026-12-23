/* Bauteile der Song-Achterbahn: Gehäuse, Türme aus Spuren, Schilder, Gleis, Zug und Tasten. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit } = Studio;
  const { COLORS, roundedBox, createPrint, printText, createNameplate, createStrip, createKey, createMaterial: material, createSolid: solid } = kit;
  const { TRACKS, TRACK_NAMES, SECTIONS } = Studio.songForm;

  const BODY_COLOR = '#eba0a3';
  const RAIL_COLOR = COLORS.darkInk;
  const TRAIN_COLORS = ['#f2b21c', '#f0e2c4', '#f0e2c4'];
  const ENERGY_HEIGHT = 0.42; // Höhe eines Energiepunkts
  const TOWER = { z: -1.95, depth: 1.9, gap: 0.09 };
  const RAIL = { samples: 480, clearance: 0.4, spread: 0.34, width: 0.15, thickness: 0.13 };
  const TIE_SPACING = 0.24;
  const POST_SPACING = 0.62;
  const WAGON = { length: 0.7, height: 0.4, width: 0.86, spacing: 0.82, lift: 0.18 };
  const TILE = { height: 0.24, lift: 0.1 };

  /** Breit: alles in einer Reihe vor der Strecke. Hochformat: kürzere Strecke, Tasten in zwei Reihen. */
  function createLayout(isPortrait) {
    const back = -3.4;
    const keyAt = (index) => (isPortrait
      ? { x: -4.25 + (index % 3) * 1.75, z: 2 + Math.floor(index / 3) * 1.75 }
      : { x: -6.65 + index * 1.62, z: 1.5 });
    return {
      isPortrait, back,
      width: isPortrait ? 10.8 : 15.4,
      front: isPortrait ? 5 : 2.85,
      track: isPortrait ? { start: -5, end: 5 } : { start: -7.3, end: 7.3 },
      tile: isPortrait ? { z: -0.05, depth: 1.6 } : { z: -0.42, depth: 0.82 },
      keySize: isPortrait ? 1.5 : 1.42,
      keys: TRACK_NAMES.map((_, index) => keyAt(index)),
      tempo: isPortrait ? { x: 1.55, z: 2.85 } : { x: 3.75, z: 1.5 },
      play: isPortrait ? { x: 4.05, z: 2.85 } : { x: 6.4, z: 1.5 },
    };
  }

  /* ---------- Gehäuse ---------- */

  function createCase({ width, front, back, track }) {
    const depth = front - back;
    const middle = (front + back) / 2;
    const group = new THREE.Group();
    group.add(
      solid(roundedBox(width, 1.2, depth, 0.5, 0.14), material(BODY_COLOR), { z: middle }),
      solid(roundedBox(width - 0.5, 0.35, depth - 0.5, 0.4, 0.05), material(COLORS.base, { roughness: 0.9 }), { y: -1.15, z: middle }),
      // Vertiefung, in der die Türme stehen
      solid(roundedBox(track.end - track.start + 0.2, 0.05, TOWER.depth + 0.24, 0.12, 0.015), material(COLORS.well, { roughness: 1 }), { y: 0.025, z: TOWER.z }),
    );
    return group;
  }

  function createCasePrint({ width, front, back, tempo, play }) {
    const middle = (front + back) / 2;
    const print = createPrint(width, front - back, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      const label = (text, { x, z }) => printText(pen, text, x, z - middle + 1.12, 0.32, { align: 'center' });
      label('Tempo', tempo);
      label('Start', play);
    });
    print.position.set(0, 0.004, middle);
    return print;
  }

  const createBackPrint = ({ width, back }) => kit.createBackPrint(width, back, 'Achterbahn', 'Ohne Tal kein Berg.');

  function createUnderside({ front, back }) {
    const plate = createNameplate(9.4, '4 Takte, 1 Song', [
      'Oben fährt immer derselbe Loop.', 'Nur die Strecke ist jedes Mal eine andere.']);
    plate.position.set(0, -1.512, (front + back) / 2);
    return plate;
  }

  /* ---------- Türme und Schilder ---------- */

  /** Ein Turm hat für jede Spur eine Platte, auch für stumme. Die sind auf null zusammengedrückt. */
  function createTower({ type }, { x, width }, index, layout) {
    const group = new THREE.Group();
    const slabs = TRACK_NAMES.map((name) => {
      const { weight, color } = TRACKS[name];
      const height = weight * ENERGY_HEIGHT;
      const mesh = solid(roundedBox(width - TOWER.gap, height - 0.02, TOWER.depth, 0.1, 0.035), material(color));
      mesh.userData = { action: 'slab', index, name, gesture: 'tap' };
      group.add(mesh);
      return { name, mesh, height, share: 0 };
    });
    group.position.set(x, 0.03, TOWER.z);
    return { group, slabs, top: 0, tile: createTile(SECTIONS[type].label, { x, width }, index, layout) };
  }

  function createTile(label, { x, width }, index, { tile, isPortrait }) {
    const tileWidth = width - TOWER.gap;
    const surface = material(COLORS.ink);
    const mesh = solid(roundedBox(tileWidth, TILE.height, tile.depth, 0.1, 0.04), surface);
    mesh.userData = { action: 'section', index, gesture: 'press' };
    const print = createPrint(tileWidth, tile.depth, (pen) => {
      pen.fillStyle = COLORS.darkInk;
      // Im Hochformat sind die Schilder schmal, dort läuft die Schrift nach oben.
      if (isPortrait) pen.rotate(-Math.PI / 2);
      const length = isPortrait ? tile.depth : tileWidth;
      const size = isPortrait ? Math.min(0.42, tileWidth * 0.6) : 0.36;
      printText(pen, label, 0, size * 0.35, size, { align: 'center', maxWidth: length - 0.16, weight: 750 });
    });
    print.position.y = 0.004;
    mesh.add(print);
    mesh.position.set(x, TILE.lift, tile.z);
    return { mesh, surface };
  }

  /* ---------- Gleis ---------- */

  /**
   * Zwei Schienen, Schwellen und Stützen. Das Gleis folgt `heights`, einer Reihe von Höhen in gleichen Abständen.
   * @returns {{ group, heights: Float32Array, xAt(sample), draw(towerTopAt), setGaps(isGap) }}
   */
  function createTrack({ track }) {
    const { samples } = RAIL;
    const step = (track.end - track.start) / (samples - 1);
    const xAt = (sample) => track.start + sample * step;
    const sampleAt = (x) => Math.min(Math.max((x - track.start) / step, 0), samples - 1);
    const heights = new Float32Array(samples).fill(RAIL.clearance);
    const centers = new Float32Array(samples * 2);
    const surface = material(RAIL_COLOR, { side: THREE.DoubleSide });
    const rails = [-1, 1].map((side) => {
      const middle = TOWER.z + side * RAIL.spread;
      return createStrip({ count: samples, back: middle - RAIL.width / 2, front: middle + RAIL.width / 2, thickness: RAIL.thickness, material: surface });
    });

    const place = (spacing) => Array.from({ length: Math.floor((track.end - track.start) / spacing) }, (_, index) => track.start + (index + 0.5) * spacing);
    const tiePlaces = place(TIE_SPACING);
    const postPlaces = place(POST_SPACING);
    const ties = instances(new THREE.BoxGeometry(0.09, 0.05, RAIL.spread * 2 + 0.24), material('#8a5563'), tiePlaces.length);
    const posts = instances(new THREE.BoxGeometry(0.1, 1, 0.1).translate(0, -0.5, 0), surface, postPlaces.length * 2);

    const group = new THREE.Group();
    group.add(...rails.map(({ mesh }) => mesh), ties, posts);
    const pose = new THREE.Object3D();
    let isGap = () => false;

    function heightAt(x) {
      const sample = sampleAt(x);
      const below = Math.floor(sample);
      const above = Math.min(below + 1, samples - 1);
      return heights[below] + (heights[above] - heights[below]) * (sample - below);
    }

    const isGapAt = (x) => isGap(Math.round(sampleAt(x)));

    function draw(towerTopAt) {
      for (let i = 0; i < samples; i++) {
        centers[2 * i] = xAt(i);
        centers[2 * i + 1] = heights[i];
      }
      rails.forEach((rail) => rail.draw(centers));
      tiePlaces.forEach((x, index) => {
        pose.position.set(x, heightAt(x) - RAIL.thickness / 2, TOWER.z);
        pose.rotation.z = Math.atan2(heightAt(x + 0.05) - heightAt(x - 0.05), 0.1);
        pose.scale.setScalar(isGapAt(x) ? 0 : 1);
        pose.updateMatrix();
        ties.setMatrixAt(index, pose.matrix);
      });
      pose.rotation.z = 0;
      postPlaces.forEach((x, index) => [-1, 1].forEach((side, offset) => {
        const length = Math.max(heightAt(x) - towerTopAt(x), 0);
        pose.position.set(x, heightAt(x), TOWER.z + side * RAIL.spread);
        pose.scale.set(1, length, 1);
        if (isGapAt(x)) pose.scale.setScalar(0);
        pose.updateMatrix();
        posts.setMatrixAt(index * 2 + offset, pose.matrix);
      }));
      ties.instanceMatrix.needsUpdate = true;
      posts.instanceMatrix.needsUpdate = true;
    }

    return {
      group, heights, xAt, heightAt, draw,
      setGaps(next) {
        isGap = next;
        rails.forEach((rail) => rail.setGaps(next));
      },
    };
  }

  function instances(geometry, surface, count) {
    const mesh = new THREE.InstancedMesh(geometry, surface, count);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }

  /* ---------- Zug und Tasten ---------- */

  function createTrain() {
    return TRAIN_COLORS.map((color) => {
      const wagon = new THREE.Group();
      const dark = material(COLORS.darkInk);
      const { length, height, width, lift } = WAGON;
      wagon.add(
        solid(roundedBox(length, height, width, 0.14, 0.05), material(color), { y: lift + height }),
        solid(roundedBox(length * 0.62, 0.04, width * 0.68, 0.1, 0.012), dark, { y: lift + height + 0.012 }),
      );
      const wheel = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 20).rotateX(Math.PI / 2);
      for (const x of [-0.19, 0.19]) {
        for (const side of [-1, 1]) wagon.add(solid(wheel, dark, { x, y: 0.15, z: side * RAIL.spread }));
      }
      wagon.position.z = TOWER.z;
      return wagon;
    });
  }

  function createTrackKey(name, { x, z }, size) {
    const key = createKey({
      size, color: TRACKS[name].color, hasLamp: false,
      drawCap(pen) {
        pen.fillStyle = COLORS.darkInk;
        printText(pen, TRACKS[name].label, 0, 0.1, 0.34, { align: 'center', maxWidth: size - 0.26, weight: 750 });
      },
    });
    key.root.position.set(x, 0, z);
    key.cap.userData = { action: 'track', name, gesture: 'press' };
    return { ...key, name, color: new THREE.Color(TRACKS[name].color), level: 0 };
  }

  Studio.coasterParts = {
    ENERGY_HEIGHT, RAIL, WAGON, TILE,
    createLayout, createCase, createCasePrint, createBackPrint, createUnderside, createTower, createTrack, createTrain, createTrackKey,
  };
})();
