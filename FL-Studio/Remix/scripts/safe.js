/* Der Tresor in 3D: Rad, Riegel und Riemen folgen dem Remix. Passt alles und läuft Musik, geht die Tür auf. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { safeParts: parts, remixRules, createStage, approach } = Studio;
  const { DEPTH, RING, BOLT, DEGREES, PULLEY } = parts;
  const { LIMITS, keyOf } = remixRules;
  const { degToRad } = THREE.MathUtils;

  const HALF_TURN = Math.PI; // Das Hauptlicht kommt von hinten, deshalb steht alles verkehrt herum. Siehe Haus im Grundkurs.
  const SPEED = { wheel: 9, plug: 11, bolt: 12, belt: 8, door: 4.5, light: 6, key: 13 };
  const PLUG = { closed: 0.28, open: -0.2 };
  const PLAY_KEY = { lift: 0.44, dip: 0.26 };
  const PIXELS = { perSemitone: 42, perBeat: 3.2 }; // Zeigerweg beim Ziehen
  const LIGHT = 70;
  const BLOCKED = new THREE.Color('#d92a20');
  const BLOCKED_GLOW = 0.35;
  const INTRO_DURATION = 1.2;
  const DECAY = 7;
  const REST = 0.002;

  /**
   * @param {object} options
   * @param {object} options.handlers onChange, onPlay, onTempo(bpm), onPitch(halbtöne), onBelt, onChords, onBeat
   */
  function createSafe({ canvas, slot, handlers, isCalm }) {
    let machine = null;
    let remix = null;
    let lock = null;
    let isPlaying = false;
    let drag = null; // { action, from, travel } solange jemand an Rad oder Tempo zieht
    let time = 0;
    let introTime = isCalm ? Infinity : 0;
    let mouth = 0;
    const pulse = { kick: 0, snare: 0, rattle: 0 };

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onPress({ action }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'belt') handlers.onBelt();
          if (action === 'chords') handlers.onChords();
          if (action === 'beat') handlers.onBeat();
        },
        onDial({ action }, delta) {
          drag ??= { action, from: action === 'pitch' ? Math.round(lock.shift) : remix.tempo, travel: 0 };
          drag.travel += delta;
          if (action === 'pitch') handlers.onPitch(drag.from + Math.round(drag.travel / PIXELS.perSemitone));
          else handlers.onTempo(THREE.MathUtils.clamp(drag.from + Math.round(drag.travel / PIXELS.perBeat), LIMITS.tempo.min, LIMITS.tempo.max));
        },
        onRelease: () => { drag = null; },
      },
    });

    /* ---------- Aufbau ---------- */

    function mark(targets, action, gesture) {
      targets.forEach((target) => Object.assign(target.userData, { action, gesture }));
      return targets;
    }

    function build(layout) {
      const root = new THREE.Group();
      root.rotation.y = HALF_TURN;
      const deck = new THREE.Group();
      // Platz für die offene Tür oder die Klappe
      if (layout.isPortrait) deck.position.z = -2; else deck.position.x = -1;
      root.add(deck);
      const front = new THREE.Group(); // alles, was außen auf der Vorderseite sitzt
      front.position.z = DEPTH / 2;

      const body = parts.createBody(layout);
      const gates = parts.createGates();
      const wheel = parts.createWheel();
      const wheelPulley = parts.createPulley(PULLEY.wheel);
      wheel.root.add(wheelPulley);
      [gates.root, wheel.root].forEach((group) => group.position.set(layout.lock.x, layout.lock.y, 0));
      const tempo = parts.createTempoDial();
      tempo.root.position.set(layout.tempo.x, layout.tempo.y, 0);
      const belt = parts.createBelt(layout);
      front.add(gates.root, wheel.root, tempo.root, belt.root);

      const room = parts.createRoom(layout);
      const door = parts.createDoor(layout);
      const screen = parts.createScreen(layout.screen);
      const key = parts.createStartKey(layout.play);
      deck.add(...body, ...parts.createInscriptions(layout), front, room.root, door.root, screen.frame, screen.board.mesh, key.root);

      const targets = [
        ...mark(gates.targets, 'chords', 'tap'), ...mark([...wheel.targets], 'pitch', 'dial'), ...mark(tempo.targets, 'tempo', 'dial'),
        ...mark([...belt.targets, ...wheelPulley.children], 'belt', 'tap'), ...mark(door.targets, 'beat', 'tap'), ...mark([key.cap], 'play', 'press'),
      ];
      return {
        layout, root, gates, wheel, tempo, belt, room, door, screen, key, targets, blockers: body,
        turn: lock?.shift ?? 0, dial: parts.tempoDegrees(remix?.tempo ?? 100), grip: 0, opening: 0, light: 0,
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
      machine.key.showPlaying(isPlaying);
      if (remix) showTexts();
      const { layout } = machine;
      stage.show({
        root: machine.root,
        bounds: { width: layout.width + (isPortrait ? 0 : 2), depth: DEPTH + (isPortrait ? 4.4 : 1), height: 1.7, top: layout.height - 1.3 },
        elevation: isPortrait ? 12 : 10,
        azimuth: 180 - (isPortrait ? 8 : 13),
        targets: machine.targets, blockers: machine.blockers,
      });
    }

    function showTexts() {
      machine.screen.board.write(String(remix.tempo));
      machine.door.sign.write(keyOf(lock.set), lock.set.symbols);
    }

    /* ---------- Zustand von außen ---------- */

    function setRemix(nextRemix, nextLock) {
      remix = nextRemix;
      lock = nextLock;
      showTexts();
    }

    function setPlaying(value) {
      if (value !== isPlaying) machine.key.press = 1;
      isPlaying = value;
      if (!value) mouth = 0;
      machine.key.showPlaying(value);
    }

    /** Ein Sechzehntel ist gerade zu hören. */
    function showStep({ place, isKick, isSnare }) {
      if (isKick) pulse.kick = 1;
      if (isSnare) pulse.snare = 1;
      if (place % 4 === 0) pulse.rattle = 1;
    }

    /* ---------- Bewegung ---------- */

    let motion = 0;
    function ease(value, target, speed, dt) {
      const eased = isCalm ? target : approach(value, target, speed, dt);
      const result = Math.abs(target - eased) < REST ? target : eased;
      motion = Math.max(motion, Math.abs(target - result));
      return result;
    }

    function moveLock(dt) {
      const { gates, wheel, tempo, belt } = machine;
      machine.dial = ease(machine.dial, parts.tempoDegrees(remix.tempo), SPEED.wheel, dt);
      machine.grip = ease(machine.grip, remix.mode === 'resample' ? 1 : 0, SPEED.belt, dt);
      machine.turn = ease(machine.turn, lock.shift, SPEED.wheel, dt);
      tempo.knob.rotation.z = -degToRad(machine.dial);
      const isStuck = isPlaying && !lock.isOpen;
      const shake = isStuck && !isCalm ? Math.sin(time * 70) * pulse.rattle * 0.02 : 0;
      wheel.root.rotation.z = -degToRad(machine.turn * DEGREES.wheel) + shake;
      belt.setGrip(machine.grip);
      belt.roll(machine.dial);
      gates.plugs.forEach((plug, note) => {
        plug.position.z = ease(plug.position.z, lock.scale.includes(note) ? PLUG.open : PLUG.closed, SPEED.plug, dt);
      });
      wheel.bolts.forEach(({ bolt, material, color }, index) => {
        const { isBlocked } = lock.bolts[index];
        // Erst drehen, dann einrasten: Unterwegs ziehen sich die Bolzen zurück.
        const isArriving = Math.abs(machine.turn - lock.shift) > 0.12;
        bolt.position.y = ease(bolt.position.y, isBlocked || isArriving ? BOLT.blocked : BOLT.home, SPEED.bolt, dt);
        material.emissiveIntensity = ease(material.emissiveIntensity, isBlocked ? BLOCKED_GLOW : 0, SPEED.light, dt);
        material.color.lerpColors(color, BLOCKED, material.emissiveIntensity / BLOCKED_GLOW);
      });
      return shake;
    }

    function moveRoom(dt, shake) {
      const { door, room, layout } = machine;
      const isOpen = isPlaying && lock.isOpen;
      machine.opening = ease(machine.opening, isOpen ? 1 : 0, SPEED.door, dt);
      machine.light = ease(machine.light, isOpen ? 1 : 0, SPEED.light, dt);
      door.swing(machine.opening, shake * 0.6);
      room.root.visible = machine.opening > 0.001 || shake !== 0;
      room.light.intensity = LIGHT * machine.light * (0.75 + 0.25 * pulse.snare);
      room.setMouth(mouth);
      const size = layout.singer;
      room.singer.scale.set(size * (1 + pulse.kick * 0.05), size * (1 - pulse.kick * 0.08), size * (1 + pulse.kick * 0.05));
      room.speakers.forEach((speaker) => speaker.scale.setScalar(1 + pulse.kick * 0.05));
      if (!isCalm && machine.opening > 0) room.globe.rotation.y += dt * 0.9;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      if (!remix) return false;
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      time += dt;
      motion = 0;
      moveRoom(dt, moveLock(dt));
      Object.keys(pulse).forEach((name) => { pulse[name] *= Math.exp(-DECAY * dt); });
      machine.key.press = ease(machine.key.press ?? 0, 0, SPEED.key, dt);
      machine.key.cap.position.y = PLAY_KEY.lift - machine.key.press * PLAY_KEY.dip;
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setRemix, setPlaying, showStep,
      setMouth(opening) { mouth = opening; },
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(name) {
        const { gates, wheel, tempo, door, key, belt } = machine;
        if (name === 'chords') return stage.screenPosition(gates.root, new THREE.Vector3(Math.sin(degToRad(15)) * 2.1, Math.cos(degToRad(15)) * 2.1, RING.depth + 0.1));
        if (name === 'belt') return stage.screenPosition(belt.targets[1]);
        return stage.screenPosition({ pitch: wheel.targets[2], tempo: tempo.targets[0], beat: door.targets[1], play: key.cap }[name]);
      },
    };
  }

  Studio.createSafe = createSafe;
})();
