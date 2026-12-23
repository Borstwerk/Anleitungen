/* Die Mischbühne in 3D: Figuren verschieben ändert Panorama und Lautstärke, die Sonne zeigt den Pegel des Masters. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { stageParts: parts, tracks, limits, isAudible, createStage, approach, spreadCrowd } = Studio;

  const PLAY_KEY = { lift: 0.44, dip: 0.26 };
  const KEY = { up: 0.46, down: 0.24 };
  const SPEED = { walk: 8, turn: 9, change: 9, key: 14, level: 26, needle: 9, heat: 5 };
  const PERSONAL_SPACE = 1.6;
  const NARROW_IN_MONO = 0.12;
  const QUIETEST_PLACE = -20; // Dezibel. Alles darunter steht ganz hinten.
  const DRIVE_PER_PIXEL = 0.05;
  const INTRO_DURATION = 1.5;
  const REST = 0.002;
  const SILENT = { master: 0 };
  const toDecibels = (factor) => 20 * Math.log10(Math.max(factor, 1e-3));
  const clamp = (value, { min, max }) => Math.min(Math.max(value, min), max);

  /**
   * @param {object} options
   * @param {object} options.handlers onChange, onPlay, onLimiter, onMono, onDrive(change), onSelect(name), onPlace(name, { pan, level })
   * @param {boolean} options.isCalm lässt Auftritt und Übergänge weg, für reduzierte Bewegung
   */
  function createMixStage({ canvas, slot, handlers, isCalm }) {
    let machine = null;
    let mix = Studio.copyMix(Studio.mixes.chaos);
    let selected = 'lead';
    let isPlaying = false;
    let levels = SILENT;
    let needle = -60;
    let heat = 0;
    let introTime = isCalm ? Infinity : 0;
    let drag = null; // { name, x, z }

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial({ action, name }, pixels, move) {
          if (action === 'drive') handlers.onDrive(pixels * DRIVE_PER_PIXEL);
          if (action === 'track') carry(name, move);
        },
        onRelease() { drag = null; },
        onPress({ action, name }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'limiter') handlers.onLimiter();
          if (action === 'mono') handlers.onMono();
          if (action === 'track') handlers.onSelect(name);
        },
      },
    });

    /* ---------- Platz und Einstellung ---------- */

    const loudest = limits.level.max;

    function toPlace({ pan, level }) {
      const { floor } = machine.layout;
      const share = (Math.max(level, QUIETEST_PLACE) - QUIETEST_PLACE) / (loudest - QUIETEST_PLACE);
      return { x: (pan / 100) * floor.right, z: floor.back + share * (floor.front - floor.back) };
    }

    function toSettings({ x, z }) {
      const { floor } = machine.layout;
      const share = (z - floor.back) / (floor.front - floor.back);
      const snap = (value, { step }) => Math.round(value / step) * step;
      return {
        pan: clamp(snap((x / floor.right) * 100, limits.pan), limits.pan),
        level: clamp(snap(QUIETEST_PLACE + share * (loudest - QUIETEST_PLACE), limits.level), limits.level),
      };
    }

    function carry(name, move) {
      if (!drag) {
        drag = { name, ...toPlace(mix[name]) };
        handlers.onSelect(name);
      }
      const { floor } = machine.layout;
      const { x, z } = stage.toPlane(machine.deck, move);
      drag.x = clamp(drag.x + x, { min: floor.left, max: floor.right });
      drag.z = clamp(drag.z + z, { min: floor.back, max: floor.front });
      handlers.onPlace(name, toSettings(drag));
    }

    function arrange() {
      const wishes = tracks.map(({ name }) => {
        const isCarried = drag?.name === name;
        const { x, z } = isCarried ? drag : toPlace(mix[name]);
        return { x: mix.master.isMono ? x * NARROW_IN_MONO : x, z, isFixed: isCarried };
      });
      return spreadCrowd(wishes, machine.layout.floor, PERSONAL_SPACE * machine.layout.scale);
    }

    /* ---------- Aufbau ---------- */

    function build(layout) {
      const root = new THREE.Group();
      const deck = new THREE.Group();
      deck.position.z = -(layout.front + layout.back) / 2;
      root.add(deck);
      const body = parts.createCase(layout);
      const backdrop = parts.createBackdrop(layout);
      const controls = parts.createControls(layout);
      const performers = tracks.map(({ name, needsLowCut }) => ({
        ...parts.createPerformer(name), needsLowCut, level: 0, facing: 1, mudSize: 0, beltSize: 0, haloSize: 0, spotSize: 0, isPlaced: false,
      }));
      performers.forEach((performer) => performer.root.scale.setScalar(layout.scale));
      deck.add(
        body, parts.createFloor(layout), parts.createBarPrint(layout), parts.createBackPrint(layout), parts.createUnderside(layout),
        backdrop.group, ...controls.roots, ...performers.map((performer) => performer.root),
      );
      return {
        layout, root, deck, backdrop, controls, performers,
        targets: [...controls.targets, ...performers.flatMap((performer) => performer.targets)],
        blockers: [...body.children, ...backdrop.blockers],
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
      machine.controls.playKey.showPlaying(isPlaying);
      stage.show({
        root: machine.root,
        bounds: { width: layout.width + 0.2, depth: layout.front - layout.back, height: 1.45, top: 3 },
        elevation: isPortrait ? 42 : 30,
        azimuth: isPortrait ? 6 : 11,
        targets: machine.targets,
        blockers: machine.blockers,
      });
    }

    /* ---------- Zustand von außen ---------- */

    function setMix(next) { mix = next; }
    function setSelected(name) { selected = name; }

    /** @param {object} next Ausschlag je Spur und des Masters, 1 entspricht 0 dB */
    function setLevels(next) { levels = next; }

    function setPlaying(value) {
      if (value !== isPlaying) machine.controls.playKey.press = 1;
      isPlaying = value;
      if (!value) levels = SILENT;
      machine.controls.playKey.showPlaying(value);
    }

    /* ---------- Bewegung ---------- */

    let motion = 0;
    function ease(value, target, speed, dt) {
      const next = isCalm ? target : approach(value, target, speed, dt);
      motion = Math.max(motion, Math.abs(target - next));
      return next;
    }

    function movePerformers(dt) {
      const places = arrange();
      machine.performers.forEach((performer, index) => {
        const { name, root, turntable, figure, mud, belt, halo, spot } = performer;
        const settings = mix[name];
        const isHeard = isAudible(mix, name);
        const place = places[index];
        const speed = performer.isPlaced ? (drag?.name === name ? 40 : SPEED.walk) : Infinity;
        performer.isPlaced = true;
        root.position.x = ease(root.position.x, place.x, speed, dt);
        root.position.z = ease(root.position.z, place.z, speed, dt);
        performer.level = ease(performer.level, isHeard ? Math.min(levels[name] ?? 0, 1) : 0, SPEED.level, dt);
        figure.move(performer.level);
        // Der Gürtel hält auch das Hüpfen klein.
        turntable.position.y = performer.level * (settings.isCompressed ? 0.12 : 0.42);
        performer.facing = ease(performer.facing, isHeard ? 1 : 0, SPEED.turn, dt);
        turntable.rotation.y = (1 - performer.facing) * Math.PI;
        performer.mudSize = ease(performer.mudSize, performer.needsLowCut && !settings.hasLowCut && isHeard ? 1 : 0, SPEED.change, dt);
        mud.scale.setScalar(Math.max(performer.mudSize, 0.001));
        performer.beltSize = ease(performer.beltSize, settings.isCompressed ? 1 : 0, SPEED.change, dt);
        belt.visible = performer.beltSize > 0.02;
        belt.scale.setScalar(1.7 - performer.beltSize * 0.7);
        performer.haloSize = ease(performer.haloSize, isHeard ? settings.send / limits.send.max : 0, SPEED.change, dt);
        halo.forEach((ring, step) => {
          ring.material.opacity = Math.min(performer.haloSize * 2.4, 1) * (0.85 - step * 0.22);
          ring.visible = performer.haloSize > 0.02;
          ring.scale.setScalar(0.8 + performer.haloSize * 0.35 + performer.level * 0.12);
        });
        performer.spotSize = ease(performer.spotSize, name === selected ? 1 : 0, SPEED.key, dt);
        spot.material.opacity = performer.spotSize;
      });
    }

    function moveSun(dt) {
      const decibels = toDecibels(levels.master);
      // Nach oben springt der Zeiger sofort, zurück sinkt er langsam. So sieht man Spitzen.
      needle = decibels > needle ? decibels : ease(needle, Math.max(decibels, -60), SPEED.needle, dt);
      heat = decibels > 0 ? 1 : ease(heat, 0, SPEED.heat, dt);
      machine.backdrop.show({ decibels: needle, heat, isLimited: mix.master.isLimited });
    }

    function moveControls(dt) {
      const { switches, playKey, turnKnob } = machine.controls;
      switches.forEach((key) => {
        const isOn = key.name === 'mono' ? mix.master.isMono : mix.master.isLimited;
        key.level = ease(key.level, isOn ? 1 : 0, SPEED.key, dt);
        key.cap.position.y = KEY.up + (KEY.down - KEY.up) * key.level;
        key.material.emissiveIntensity = 0.3 * key.level;
        key.glow.material.opacity = 0.35 * key.level;
      });
      turnKnob(mix.master.drive);
      playKey.press = ease(playKey.press, 0, 13, dt);
      playKey.cap.position.y = PLAY_KEY.lift - playKey.press * PLAY_KEY.dip;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      motion = 0;
      movePerformers(dt);
      moveSun(dt);
      moveControls(dt);
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setMix, setSelected, setLevels, setPlaying,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(kind, name) {
        const { playKey, knob, switches } = machine.controls;
        const performer = machine.performers.find((entry) => entry.name === name);
        const part = { play: playKey.cap, drive: knob, key: switches.find((key) => key.name === name)?.cap, track: performer?.root }[kind];
        return stage.screenPosition(part, kind === 'track' ? new THREE.Vector3(0, 0.8, 0.5) : undefined);
      },
    };
  }

  Studio.createMixStage = createMixStage;
})();
