/*
 * Die Song-Achterbahn: Jeder Abschnitt ist ein Turm aus Spuren, obendrauf liegt die Energiekurve als Gleis.
 * Ein Zug fährt die Stelle ab, die gerade zu hören ist.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, coasterParts: parts, songForm, createEnergyCurve, createStage, approach } = Studio;
  const { ENERGY_HEIGHT, RAIL, WAGON, TILE } = parts;
  const { degToRad } = THREE.MathUtils;

  const PLAY_KEY = { size: 1.5, lift: 0.44, dip: 0.26 };
  const TRACK_KEY = { on: 0.24, off: 0.46 };
  const SPEED = { build: 7, train: 16, key: 14 };
  const HOP_HEIGHT = 0.5;
  const TEMPO_PER_PIXEL = 0.25;
  const INTRO_DURATION = 1.5;
  const REST = 0.002;
  const TILE_COLORS = { idle: new THREE.Color(kit.COLORS.ink), selected: new THREE.Color('#f2b21c') };
  const SPENT_KEY = new THREE.Color('#6d4a58');

  /**
   * @param {object} options
   * @param {object} options.handlers onChange, onPlay, onTempo(delta), onSection(index), onTrack(name), onSlab(index, name)
   * @param {boolean} options.isCalm lässt Auftritt und Übergänge weg, für reduzierte Bewegung
   */
  function createCoaster({ canvas, slot, handlers, isCalm }) {
    let machine = null;
    let sections = [];
    let selected = 0;
    let curve = null;
    let trainBar = 0;
    let playingIndex = null;
    let isPlaying = false;
    let introTime = isCalm ? Infinity : 0;

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial: (_, pixels) => handlers.onTempo(pixels * TEMPO_PER_PIXEL),
        onPress({ action, index, name }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'section') handlers.onSection(index);
          if (action === 'track') handlers.onTrack(name);
          if (action === 'slab') handlers.onSlab(index, name);
        },
      },
    });

    /* ---------- Aufbau ---------- */

    function build(layout) {
      const root = new THREE.Group();
      const body = parts.createCase(layout);
      const track = parts.createTrack(layout);
      const train = parts.createTrain();
      const keys = songForm.TRACK_NAMES.map((name, index) => parts.createTrackKey(name, layout.keys[index], layout.keySize));
      const knob = kit.createKnob({ ...layout.tempo, radius: 0.62 });
      knob.children.forEach((mesh) => { mesh.userData = { action: 'tempo', gesture: 'dial' }; });
      const playKey = kit.createPlayKey(PLAY_KEY.size);
      playKey.root.position.set(layout.play.x, 0, layout.play.z);
      playKey.cap.userData = { action: 'play', gesture: 'press' };
      playKey.press = 0;
      const towerHall = new THREE.Group();
      root.add(
        body, parts.createCasePrint(layout), parts.createBackPrint(layout), parts.createUnderside(layout),
        towerHall, track.group, ...train, ...keys.map((key) => key.root), knob, playKey.root,
      );
      // Die Bühne dreht um den Nullpunkt, deshalb das Gerät mittig setzen.
      const middle = (layout.front + layout.back) / 2;
      root.children.forEach((child) => { child.position.z -= middle; });
      const fixedTargets = [...keys.map((key) => key.cap), ...knob.children, playKey.cap];
      return {
        layout, root, body, track, train, trainX: null, keys, knob, playKey, towerHall, towers: [], fixedTargets,
        // Die Bühne liest diese Liste bei jedem Klick. Neue Türme tragen sich hier ein.
        targets: [...fixedTargets],
      };
    }

    function frame() {
      const { width, height } = slot.getBoundingClientRect();
      if (!width) return;
      const isPortrait = width / height < 1;
      if (machine?.layout.isPortrait === isPortrait) {
        stage.measure();
        return;
      }
      machine = build(parts.createLayout(isPortrait));
      const { layout } = machine;
      if (sections.length) rebuildTowers();
      stage.show({
        root: machine.root,
        bounds: { width: layout.width + 0.4, depth: layout.front - layout.back, height: 1.5, top: 4.9 },
        elevation: isPortrait ? 38 : 27,
        azimuth: isPortrait ? 0 : -20,
        targets: machine.targets,
        blockers: machine.body.children,
      });
    }

    const barToX = (bar) => {
      const { start, end } = machine.layout.track;
      return start + (bar / curve.total) * (end - start);
    };

    /** Neue Türme übernehmen die Höhe der alten an derselben Stelle, damit nichts springt. */
    function rebuildTowers() {
      const before = machine.towers;
      before.forEach(({ group, tile }) => [group, tile.mesh].forEach(discard));
      machine.towers = sections.map((section, index) => {
        const x = barToX(curve.starts[index]);
        const width = barToX(curve.starts[index] + section.bars) - x;
        const tower = parts.createTower(section, { x: x + width / 2, width }, index, machine.layout);
        tower.end = x + width;
        tower.slabs.forEach((slab, layer) => { slab.share = before[index]?.slabs[layer].share ?? 0; });
        machine.towerHall.add(tower.group, tower.tile.mesh);
        return tower;
      });
      machine.targets.splice(0, Infinity, ...machine.fixedTargets, ...machine.towers.flatMap(({ slabs, tile }) => [tile.mesh, ...slabs.map(({ mesh }) => mesh)]));
      setTrackGaps();
    }

    function discard(object) {
      object.removeFromParent();
      object.traverse((node) => {
        node.geometry?.dispose();
        node.material?.map?.dispose();
        node.material?.dispose();
      });
    }

    function setTrackGaps() {
      const barAt = (sample) => (sample / (RAIL.samples - 1)) * curve.total;
      machine.track.setGaps((sample) => curve.gaps.some(({ from, to }) => barAt(sample) > from && barAt(sample) < to));
    }

    /* ---------- Zustand von außen ---------- */

    const shapeOf = (list) => list.map(({ type, bars }) => `${type}${bars}`).join();

    function setArrangement(nextSections, nextSelected) {
      const isReshaped = shapeOf(nextSections) !== shapeOf(sections);
      sections = nextSections;
      selected = nextSelected;
      curve = createEnergyCurve(sections);
      if (isReshaped) rebuildTowers(); else setTrackGaps();
    }

    /** @param {number} bar Stelle auf der Strecke, @param {number | null} index Abschnitt, der gerade klingt */
    function setPosition(bar, index) {
      trainBar = bar;
      playingIndex = index;
    }

    function setTempo(share) {
      machine.knob.rotation.y = degToRad(135 - share * 270);
    }

    function setPlaying(value) {
      if (value !== isPlaying) machine.playKey.press = 1;
      isPlaying = value;
      machine.playKey.showPlaying(value);
    }

    /* ---------- Bewegung ---------- */

    /** Nähert an und meldet in `motion`, wie weit es noch ist. */
    let motion = 0;
    function ease(value, target, speed, dt) {
      const next = isCalm ? target : approach(value, target, speed, dt);
      motion = Math.max(motion, Math.abs(target - next));
      return next;
    }

    function moveTowers(dt) {
      machine.towers.forEach((tower, index) => {
        let top = 0;
        tower.slabs.forEach((slab) => {
          slab.share = ease(slab.share, sections[index].tracks.includes(slab.name) ? 1 : 0, SPEED.build, dt);
          top += slab.height * slab.share;
          slab.mesh.visible = slab.share > 0.02;
          slab.mesh.scale.y = Math.max(slab.share, 0.02);
          slab.mesh.position.y = top;
        });
        tower.top = top + tower.group.position.y;
        const { mesh, surface } = tower.tile;
        surface.color.copy(index === selected ? TILE_COLORS.selected : TILE_COLORS.idle);
        mesh.position.y = ease(mesh.position.y, TILE.lift + (index === playingIndex ? 0.14 : 0), SPEED.key, dt);
      });
    }

    function moveTrack(dt) {
      const { track, towers } = machine;
      for (let i = 0; i < RAIL.samples; i++) {
        const bar = (i / (RAIL.samples - 1)) * curve.total;
        track.heights[i] = ease(track.heights[i], curve.heightAt(Math.min(bar, curve.total - 0.001)) * ENERGY_HEIGHT + RAIL.clearance, SPEED.build, dt);
      }
      track.draw((x) => (towers.find(({ end }) => x <= end) ?? towers.at(-1)).top);
    }

    /** Über eine Lücke im Gleis springt der Zug im Bogen. */
    function trainHeightAt(x) {
      const gap = curve.gaps.map(({ from, to }) => ({ from: barToX(from), to: barToX(to) })).find(({ from, to }) => x > from && x < to);
      const hop = gap ? Math.sin(((x - gap.from) / (gap.to - gap.from)) * Math.PI) * HOP_HEIGHT : 0;
      return machine.track.heightAt(x) + hop;
    }

    function moveTrain(dt) {
      const { train, layout } = machine;
      const target = Math.max(barToX(trainBar), layout.track.start + WAGON.length / 2);
      machine.trainX = machine.trainX === null ? target : ease(machine.trainX, target, SPEED.train, dt);
      train.forEach((wagon, index) => {
        const x = machine.trainX - index * WAGON.spacing;
        // Am Anfang der Strecke kommen die hinteren Wagen erst nach und nach dazu.
        wagon.scale.setScalar(Math.min(Math.max((x - layout.track.start) / (WAGON.length / 2), 0), 1));
        wagon.position.x = x;
        wagon.position.y = trainHeightAt(x) + RAIL.thickness / 2 - 0.04;
        wagon.rotation.z = Math.atan2(trainHeightAt(x + 0.2) - trainHeightAt(x - 0.2), 0.4);
      });
    }

    function moveKeys(dt) {
      const { keys, playKey } = machine;
      keys.forEach((key) => {
        const isOn = sections[selected].tracks.includes(key.name);
        key.level = ease(key.level, isOn ? 1 : 0, SPEED.key, dt);
        key.cap.position.y = TRACK_KEY.off + (TRACK_KEY.on - TRACK_KEY.off) * key.level;
        key.material.color.copy(SPENT_KEY).lerp(key.color, 0.35 + 0.65 * key.level);
        key.material.emissiveIntensity = 0.18 * key.level;
        key.glow.material.opacity = 0.3 * key.level;
      });
      playKey.press = ease(playKey.press, 0, 13, dt);
      playKey.cap.position.y = PLAY_KEY.lift - playKey.press * PLAY_KEY.dip;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      motion = 0;
      moveTowers(dt);
      moveTrack(dt);
      moveTrain(dt);
      moveKeys(dt);
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setArrangement, setPosition, setTempo, setPlaying,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(kind, index = 0, name) {
        const { towers, keys, knob, playKey } = machine;
        const part = {
          play: () => playKey.cap, tempo: () => knob.children[0], tile: () => towers[index].tile.mesh,
          key: () => keys.find((key) => key.name === name).cap, slab: () => towers[index].slabs.find((slab) => slab.name === name).mesh,
        }[kind]();
        return stage.screenPosition(part, kind === 'slab' ? new THREE.Vector3(0, -0.12, 0.95) : undefined);
      },
    };
  }

  Studio.createCoaster = createCoaster;
})();
