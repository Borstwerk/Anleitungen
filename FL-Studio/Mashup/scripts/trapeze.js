/* Die Zirkusnummer in 3D. Tempo ist der Takt des Schwingens, Lautstärke die Weite, und die Kugel ist der Bass. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { trapezeParts: parts, createStage, approach, REST_POSE, swingAt, songGrid } = Studio;
  const { FLOOR, CURB, PLATFORM, BALL } = parts;

  const HALF_TURN = Math.PI; // Das Hauptlicht kommt von hinten, deshalb steht alles verkehrt herum. Siehe Haus im Grundkurs.
  const SPEED = { level: 7, bulb: 14, thin: 6, spot: 6, key: 13 };
  const PLAY_KEY = { lift: 0.44, dip: 0.26 };
  const GHOSTS = 3;
  const GHOST_DELAY = 1.5; // Sechzehntel zwischen zwei Doppelgängern
  const GHOST_STRENGTH = 0.5;
  const FLIGHT = 0.34; // Sekunden, die die Kugel in der Luft ist
  const ARC = 0.7;
  const SPOT = { opacity: 0.2, calm: new THREE.Color('#fff3c4'), alarm: new THREE.Color('#ff5a3c') };
  const BULB_GLOW = 1.5;
  const INTRO_DURATION = 1.2;
  const DECAY = 8;
  const REST = 0.002;

  /**
   * @param {object} options
   * @param {object} options.handlers onChange, onPlay, onAct, onKey, onJump(takt)
   */
  function createTrapezeAct({ canvas, slot, handlers, isCalm }) {
    let model = null;
    let pose = REST_POSE;
    let texts = ['', ''];
    let isPlaying = false;
    let time = 0;
    let introTime = isCalm ? Infinity : 0;
    let beat = 0; // Stoß auf jedem Schlag

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial: () => {},
        onPress({ action, bar }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'act') handlers.onAct();
          if (action === 'key') handlers.onKey();
          if (action === 'jump') handlers.onJump(bar);
        },
      },
    });

    /* ---------- Aufbau ---------- */

    function mark(targets, action, gesture, data = {}) {
      targets.forEach((target) => Object.assign(target.userData, { action, gesture, ...data }));
      return targets;
    }

    function createArtist(song, layout) {
      const spot = parts.createSpot(layout.rope + 2.4);
      return { ...parts.createTrapeze(song, layout), spot, level: 0, thin: 0, angle: 0 };
    }

    function build(layout) {
      const root = new THREE.Group();
      root.rotation.y = HALF_TURN;
      const ring = parts.createRing(layout);
      const podium = parts.createPodium(layout);
      const lights = parts.createLights(layout);
      const board = parts.createBoard(layout);
      const frame = parts.createFrame(layout);
      const artists = { a: createArtist('a', layout), b: createArtist('b', layout) };
      const ghosts = parts.createGhosts(artists.a, GHOSTS);
      const balls = [parts.createIronBall(), parts.createIronBall()];
      root.add(
        ring.root, ring.nameplate, podium.root, lights.root, board.root, ...frame,
        ...ghosts.map((ghost) => ghost.root), ...Object.values(artists).flatMap((artist) => [artist.root, artist.spot]), ...balls.map((iron) => iron.root),
      );
      const targets = [
        ...mark([podium.key.cap], 'play', 'press'), ...mark(board.targets, 'act', 'tap'), ...mark(artists.b.targets, 'key', 'tap'),
        ...lights.bulbs.flatMap((bulb, bar) => mark(bulb.targets, 'jump', 'tap', { bar })),
      ];
      return {
        layout, root, key: podium.key, lights, board, artists, ghosts, balls, targets,
        blockers: [...ring.root.children, ...podium.solids, ...artists.a.targets],
        throwing: { from: null, holder: 'a', elapsed: FLIGHT }, second: 0, stretch: 1, press: 0,
      };
    }

    function frame() {
      const { width, height } = slot.getBoundingClientRect();
      if (!width) return;
      const isPortrait = width / height < 1.05;
      if (model?.layout.isPortrait === isPortrait) {
        stage.measure();
        return;
      }
      model = build(parts.createLayout(isPortrait));
      model.key.showPlaying(isPlaying);
      model.board.write(...texts);
      const { layout } = model;
      stage.show({
        root: model.root,
        bounds: { width: layout.width, depth: layout.depth, height: -(FLOOR - CURB), top: layout.top + 1.3 },
        elevation: 9,
        azimuth: 180 - (isPortrait ? 8 : 12),
        targets: model.targets, blockers: model.blockers,
      });
    }

    /* ---------- Zustand von außen ---------- */

    function setTexts(title, detail) {
      if (texts[0] === title && texts[1] === detail) return;
      texts = [title, detail];
      model.board.write(title, detail);
    }

    function setPlaying(value) {
      if (value !== isPlaying) model.press = 1;
      isPlaying = value;
      if (!value) pose = REST_POSE;
      model.key.showPlaying(value);
    }

    /* ---------- Bewegung ---------- */

    let motion = 0;
    function ease(value, target, speed, dt) {
      const eased = isCalm ? target : approach(value, target, speed, dt);
      const result = Math.abs(target - eased) < REST ? target : eased;
      motion = Math.max(motion, Math.abs(target - result));
      return result;
    }

    const lampOf = (song) => new THREE.Vector3((song === 'a' ? -1 : 1) * model.layout.halfSpan * 0.42, model.layout.top + 0.4, 2.6);

    function moveArtist(song, dt) {
      const artist = model.artists[song];
      const { rope, swing, singer: size } = model.layout;
      const target = pose[song];
      artist.level = ease(artist.level, isPlaying ? target.level : 0, SPEED.level, dt);
      artist.thin = ease(artist.thin, target.thin, SPEED.thin, dt);
      artist.angle = isCalm ? 0 : swing * artist.level * target.swing;
      artist.swing.rotation.z = artist.angle;
      artist.ropes.scale.y = model.stretch;
      artist.cargo.position.y = -rope * model.stretch;

      const bounce = beat * artist.level;
      const slim = 1 - 0.72 * artist.thin;
      artist.singer.scale.set(size * slim * (1 + bounce * 0.04), size * (1 - bounce * 0.07), size * slim * (1 + bounce * 0.04));
      const isShaking = pose.isRubbing && !isCalm;
      artist.singer.rotation.set(isShaking ? Math.sin(time * 47) * 0.05 : 0, 0, isShaking ? Math.sin(time * 61 + (song === 'a' ? 0 : 2)) * 0.07 : 0);
      artist.dentures.setMouth(target.mouth);

      const { spot } = artist;
      spot.material.opacity = ease(spot.material.opacity, isPlaying ? target.level * SPOT.opacity : 0, SPEED.spot, dt);
      spot.visible = spot.material.opacity > 0.004;
      spot.material.color.copy(pose.isRubbing ? SPOT.alarm : SPOT.calm);
      spot.position.copy(lampOf(song));
      const anchor = anchorOf(song);
      // lookAt rechnet in Weltkoordinaten.
      spot.lookAt(model.root.localToWorld(new THREE.Vector3(anchor.x, anchor.y + 1.3, 0)));
    }

    /** Wo hängt die Kugel, wenn jemand sie trägt, und wo liegt sie sonst? */
    function anchorOf(holder) {
      const { pivot, top, rope, dropX } = model.layout;
      if (holder === 'floor') return new THREE.Vector3(dropX, FLOOR + 2 * BALL.radius + BALL.chain, 0);
      const { angle } = model.artists[holder];
      const length = rope * model.stretch + PLATFORM.height;
      const side = holder === 'a' ? -1 : 1;
      return new THREE.Vector3(side * (pivot - Math.sin(angle) * length), top - 0.1 - Math.cos(angle) * length, 0);
    }

    function moveBalls(dt) {
      const { balls: [first, second], throwing } = model;
      if (pose.holder !== throwing.holder) Object.assign(throwing, { from: first.root.position.clone(), holder: pose.holder, elapsed: isCalm ? FLIGHT : 0 });
      throwing.elapsed = Math.min(FLIGHT, throwing.elapsed + dt);
      const part = throwing.elapsed / FLIGHT;
      const goal = anchorOf(throwing.holder);
      if (part < 1) {
        const isFalling = throwing.holder === 'floor';
        first.root.position.lerpVectors(throwing.from, goal, isFalling ? part * part : part);
        if (!isFalling) first.root.position.y += Math.sin(part * Math.PI) * ARC;
        motion = 1;
      } else first.root.position.copy(goal);
      const lean = (holder) => (holder === 'floor' ? 0 : (holder === 'a' ? 1 : -1) * model.artists[holder].angle);
      first.root.rotation.z = lean(throwing.holder) * part;
      first.chain.visible = throwing.holder !== 'floor';

      model.second = ease(model.second, pose.hasSecondBall ? 1 : 0, SPEED.level, dt);
      second.root.visible = model.second > 0.01;
      second.root.scale.setScalar(Math.max(model.second, 0.01));
      second.root.position.copy(anchorOf('b'));
      second.root.rotation.z = lean('b');
    }

    /** Das Echo: Doppelgänger, die weiterschwingen, wenn A schon steht. */
    function moveGhosts() {
      const { layout, ghosts } = model;
      ghosts.forEach(({ root, material, swing }, index) => {
        const strength = isPlaying ? pose.echo * GHOST_STRENGTH * 0.7 ** index : 0;
        root.visible = strength > 0.01 && !isCalm;
        material.opacity = strength;
        swing.rotation.z = layout.swing * swingAt(pose.bar * songGrid.STEPS_PER_BAR - (index + 1) * GHOST_DELAY) * Math.sqrt(pose.echo);
      });
    }

    function moveLights(dt) {
      model.lights.bulbs.forEach(({ material }, bar) => {
        const isLit = isPlaying && Math.floor(pose.bar) === bar;
        material.emissiveIntensity = ease(material.emissiveIntensity, isLit ? BULB_GLOW : 0, SPEED.bulb, dt);
      });
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      time += dt;
      motion = 0;
      // Kürzere Seile schwingen schneller, im Quadrat zum Tempo.
      model.stretch = ease(model.stretch, (REST_POSE.tempo / pose.tempo) ** 2, SPEED.level, dt);
      moveArtist('a', dt);
      moveArtist('b', dt);
      moveBalls(dt);
      moveGhosts();
      moveLights(dt);
      beat *= Math.exp(-DECAY * dt);
      model.press = ease(model.press, 0, SPEED.key, dt);
      model.key.cap.position.y = PLAY_KEY.lift - model.press * PLAY_KEY.dip;
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setTexts, setPlaying,
      setPose(next) { pose = next; },
      hitBeat() { beat = 1; },
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(name, index = 0) {
        const { key, board, artists, lights } = model;
        return stage.screenPosition({ play: key.cap, act: board.root, key: artists.b.targets[1], jump: lights.bulbs[index].targets[1] }[name]);
      },
    };
  }

  Studio.createTrapezeAct = createTrapezeAct;
})();
