/* Die Startrampe in 3D. Solange nichts läuft, steht die Rakete am Boden. Spielt der Song, hebt sie ab und landet im Outro auf dem Mond. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { rocketParts: parts, flightPlan, createScenery, createStage, approach } = Studio;
  const { altitudeAt, activeTracks, sectionAt, TOTAL_BARS } = flightPlan;

  const HALF_TURN = Math.PI; // Das Hauptlicht kommt von hinten, deshalb steht alles verkehrt herum. Siehe Haus im Grundkurs.
  const TABLE = 0.36; // Höhe des Starttischs
  const SPEED = { air: 1.5, land: 2.4, flame: 9, tile: 12, key: 13, hull: 6 };
  const LANDING = { from: TOTAL_BARS - 3.2, bars: 2.8 };
  const WIDE = 13.6; // Breite der Rampe im Querformat
  const PAD_SINK = 6;
  const CRUISE = { scale: 1.12, lift: 0.75 };
  const MOON = { y: 1.2, scale: 0.62, depth: -9, rocketScale: 0.78 };
  const PLAY_KEY = { lift: 0.44, dip: 0.26 };
  const DECAY = 7;
  const INTRO_DURATION = 1.2;
  const REST = 0.002;

  const clamp01 = (value) => Math.min(Math.max(value, 0), 1);
  const smooth = (value) => value * value * (3 - 2 * value);
  const mix = THREE.MathUtils.lerp;

  /** So weit steht die Kamera zu Beginn seitlich, in Grad. */
  const turnOf = ({ isPortrait }) => (isPortrait ? 10 : 13);

  /**
   * @param {object} options
   * @param {object} options.handlers onChange, onPlay, onTile(track, section), onEngine(track), onPilot, onMoon
   */
  function createLaunchPad({ canvas, slot, handlers, isCalm }) {
    let machine = null;
    let state = { style: null, plan: flightPlan.createPlan(), left: parts.STEPS };
    /** `phase` ist 'ground', 'flight' oder 'moon', `bar` die hörbare Stelle, `parts` die Spuren einer Probe am Boden. */
    let flight = { phase: 'ground', bar: 0, parts: null };
    let isPlaying = false;
    let air = 0;
    let land = 0;
    let time = 0;
    let motion = 0;
    let introTime = isCalm ? Infinity : 0;

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial: () => {},
        onPress({ action, name, track, section }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'tile') handlers.onTile(track, section);
          if (action === 'engine') handlers.onEngine(name);
          if (action === 'pilot') handlers.onPilot();
          if (action === 'moon') handlers.onMoon();
        },
      },
    });

    /* ---------- Aufbau ---------- */

    function build(layout) {
      const root = new THREE.Group();
      root.rotation.y = HALF_TURN;
      const deck = new THREE.Group();
      deck.position.z = -(layout.front + layout.back) / 2;
      root.add(deck);
      const ground = new THREE.Group();
      const pad = parts.createPad(layout);
      const table = new THREE.Group();
      table.position.set(layout.rocket.x, 0, layout.rocket.z);
      table.add(...parts.createLaunchTable());
      const board = parts.createBoard(layout.board);
      const key = parts.createStartKey(layout.play);
      ground.add(...pad.parts, table, board.root, key.root, parts.createBackText(layout), parts.createUnderside(layout));
      const rocket = parts.createRocket();
      rocket.root.rotation.y = THREE.MathUtils.degToRad(turnOf(layout)); // Der Pilot schaut in die Kamera.
      const moon = parts.createMoon();
      const scenery = createScenery(layout.width / WIDE);
      deck.add(ground, rocket.root, moon.root, scenery.root);
      return {
        layout, root, ground, pad, board, key, rocket, moon, scenery,
        engines: rocket.engines.map((engine) => ({ ...engine, thrust: 0, pulse: 0 })),
        targets: [...board.tiles, ...rocket.engines.flatMap(({ solids }) => solids), ...rocket.targets, key.cap, moon.ground],
        blockers: [...pad.solids, board.panel],
      };
    }

    function frame() {
      const { width, height } = slot.getBoundingClientRect();
      if (!width) return;
      const isPortrait = width / height < 1.05;
      if (machine?.layout.isPortrait === isPortrait) {
        stage.measure();
        return;
      }
      machine = build(parts.createLayout(isPortrait));
      const { layout } = machine;
      machine.key.showPlaying(isPlaying);
      applyState();
      stage.show({
        root: machine.root,
        bounds: { width: layout.width, depth: layout.front - layout.back, height: 1.45, top: 5.4 },
        elevation: isPortrait ? 20 : 15,
        azimuth: 180 + turnOf(layout),
        targets: machine.targets, blockers: machine.blockers,
      });
    }

    /* ---------- Zustand von außen ---------- */

    const lit = new THREE.Color(parts.PAINT.mustard);
    const dark = new THREE.Color(parts.PAINT.off);

    function applyState() {
      if (!machine || !state.style) return;
      const { board, pad, rocket } = machine;
      board.countdown.show(state.left);
      pad.lamps.forEach((lamp, index) => lamp.material.color.copy(index < parts.STEPS - state.left ? lit : dark));
      rocket.pilot.dress(state.style.name);
      board.tiles.forEach(({ material, userData }) => material.color.copy(state.plan[userData.track][userData.section] ? userData.color : dark));
    }

    function setState(next) {
      state = next;
      applyState();
    }

    function setPlaying(value) {
      if (value !== isPlaying) machine.key.press = 1;
      isPlaying = value;
      machine.key.showPlaying(value);
    }

    /** Ein Schritt ist gerade zu hören. */
    function showStep({ sounds }) {
      machine.engines.forEach((engine) => { if (sounds.some(({ track }) => track === engine.name)) engine.pulse = 1; });
    }

    /* ---------- Bewegung ---------- */

    function ease(value, target, speed, dt) {
      const eased = isCalm ? target : approach(value, target, speed, dt);
      const result = Math.abs(target - eased) < REST ? target : eased;
      motion = Math.max(motion, Math.abs(target - result));
      return result;
    }

    const isInFlight = () => flight.phase === 'flight' && !isCalm;

    function burningTracks() {
      if (flight.phase === 'moon') return [];
      if (flight.phase === 'flight') return activeTracks(state.plan, sectionAt(flight.bar));
      return flight.parts ? [...flight.parts] : [];
    }

    function moveRocket(dt) {
      const { rocket, layout, engines, ground, moon, scenery } = machine;
      const isUp = flight.phase !== 'ground' && !isCalm;
      air = ease(air, isUp ? 1 : 0, SPEED.air, dt);
      const approachMoon = isInFlight() ? smooth(clamp01((flight.bar - LANDING.from) / LANDING.bars)) : Number(flight.phase === 'moon' && !isCalm);
      land = ease(land, approachMoon, SPEED.land, dt);

      const way = smooth(air);
      ground.position.y = -PAD_SINK * way;
      ground.scale.setScalar(Math.max(1 - way, 0.001));
      ground.visible = way < 0.98;
      moon.root.position.y = MOON.y + MOON.depth * (1 - land);
      moon.root.scale.setScalar(Math.max(land * MOON.scale, 0.001));
      moon.root.visible = land > 0.01;
      const hover = Math.sin(time * 1.7) * 0.12 * way * (1 - land);
      rocket.root.position.set(layout.rocket.x * (1 - way), mix(TABLE, mix(CRUISE.lift, MOON.y, land), way) + hover, layout.rocket.z * (1 - way));
      rocket.root.scale.setScalar(mix(1, mix(CRUISE.scale, MOON.rocketScale, land), way));
      stage.setGround(1 - way);

      const burning = burningTracks();
      const shake = isInFlight() ? burning.length * 0.006 : 0;
      rocket.root.rotation.z = Math.sin(time * 1.1) * 0.05 * way * (1 - land) + Math.sin(time * 47) * shake;
      rocket.hull.color.lerp(hullColor.set(state.style.hull), isCalm ? 1 : 1 - Math.exp(-SPEED.hull * dt));
      rocket.pilot.root.rotation.z = Math.sin(time * 5) * 0.12 * Math.min(burning.length, 1);

      const altitude = altitudeAt(state.plan, flight.bar);
      scenery.move((bar) => altitudeAt(state.plan, bar), altitude, isInFlight() ? way * (1 - land * 0.7) : 0, time);
      engines.forEach((engine) => {
        const isBurning = burning.includes(engine.name);
        engine.thrust = ease(engine.thrust, isBurning ? 1 : 0, SPEED.flame, dt);
        engine.pulse *= Math.exp(-DECAY * dt);
        const flicker = isCalm ? 1 : 0.9 + Math.sin(time * 38 + engine.root.position.x * 9) * 0.1;
        const length = (way > 0.05 ? 1 : 0.22) * (0.75 + engine.pulse * 0.5) * (1 - land * 0.6);
        engine.flame.visible = engine.thrust > 0.02;
        engine.flame.scale.set(engine.thrust, engine.thrust * length * flicker, engine.thrust);
        engine.root.scale.set(1 + engine.pulse * 0.07, 1 - engine.pulse * 0.04, 1 + engine.pulse * 0.07);
      });
    }
    const hullColor = new THREE.Color();

    function moveBoard(dt) {
      const { board, key } = machine;
      const playing = flight.phase === 'flight' ? sectionAt(flight.bar) : null;
      board.tiles.forEach((tile) => { tile.position.z = ease(tile.position.z, tile.userData.section === playing ? 0.24 : 0.15, SPEED.tile, dt); });
      key.press = ease(key.press, 0, SPEED.key, dt);
      key.cap.position.y = PLAY_KEY.lift - key.press * PLAY_KEY.dip;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      time += dt;
      motion = 0;
      moveRocket(dt);
      moveBoard(dt);
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setState, setPlaying, showStep,
      setFlight(next) { flight = next; },
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(kind, name) {
        const { board, engines, rocket, key, moon } = machine;
        const part = {
          play: () => key.cap, tile: () => board.tiles.find(({ userData }) => userData.name === name),
          engine: () => engines.find((engine) => engine.name === name).solids[0], pilot: () => rocket.targets[2], moon: () => moon.ground,
        }[kind]();
        return stage.screenPosition(part);
      },
    };
  }

  Studio.createLaunchPad = createLaunchPad;
})();
