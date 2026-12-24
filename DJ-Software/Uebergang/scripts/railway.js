/* Die Bahn in 3D: Zwei Züge fahren am Schild „Jetzt“ vorbei, Gäste und Elefanten tanzen auf den Dächern. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { trainParts: parts, approach } = Studio;

  const INTRO = 1.4;
  const ELEPHANT_X = -2.35;
  const HOP = { time: 0.7, height: 1.5 };
  const RUMBLE = 0.035;
  const DIAL_PER_PIXEL = 0.008;
  const NAMES = ['a', 'b'];
  const HATS = ['cap', undefined, 'bobble', undefined, 'cap', undefined, 'bobble'];

  /** @param {{ onKey(name), onControl(deck, control, change) }} handlers */
  function createRailway({ canvas, slot, isCalm, onChange, guests, handlers }) {
    const root = new THREE.Group();
    const ground = parts.createGround();
    const roofPrints = parts.createRoofPrints();
    const pane = parts.createWindow();
    const trains = Object.fromEntries(NAMES.map((name) => [name, {
      ...parts.createTrain(name, roofPrints, pane), elephant: parts.createElephant(name), rise: null, air: 0, size: 0,
    }]));
    const crowd = Studio.createDanceFloor({
      places: guests.map(({ x, color }, index) => [x * parts.CAR.bar, 0, 0, 0.74 + (index % 3) * 0.05, color, HATS[index]]),
      arrival: guests.map((_, index) => index), hasSteps: false,
    });
    const jumps = guests.map(() => ({ at: null, time: HOP.time })); // `at`: 0 auf Zug A, 1 auf Zug B
    const keys = parts.createKeys();
    const regulators = parts.createRegulators();
    root.add(
      ...ground.bodies, ...ground.extras, parts.createSign(), crowd.root,
      ...Object.values(trains).flatMap(({ group, elephant }) => [group, elephant.root]),
      ...keys.roots, ...[...regulators.values()].map(({ group }) => group),
    );
    regulators.forEach((regulator, name) => {
      const [deck, control] = name.split('.');
      regulator.parts.forEach((mesh) => { mesh.userData = { action: 'control', gesture: 'dial', deck, control }; });
    });
    const pointer = Studio.createPointer(root, isCalm, 0.8);

    let view = null; // siehe show()
    let time = isCalm ? INTRO : 0;

    const stage = Studio.createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange,
        onHover() {},
        onPress({ action, name }) {
          if (action !== 'key') return;
          keys.push(name);
          handlers.onKey(name);
        },
        onDial({ deck, control }, pixels, movement) {
          const change = control === 'fader' ? stage.toPlane(root, movement).x / parts.FADER.length : pixels * DIAL_PER_PIXEL;
          handlers.onControl(deck, control, change);
        },
      },
    });
    stage.show({
      root,
      bounds: { width: 17.8, depth: 8.2, height: 1.7, top: 4.3 },
      elevation: 27, azimuth: 0,
      targets: [...keys.caps, ...[...regulators.values()].flatMap((regulator) => regulator.parts)],
      blockers: ground.bodies,
    });

    /**
     * @param {object} next
     * @param {{ beat, height, air, isRunning }} next.a, next.b je Zug: Schlag, Lautstärke, Bass
     * @param {{ x, color, isOnB }[]} next.guests
     * @param {string} next.mood Stimmung aus `checkMix`
     * @param {Set<string>} next.lit leuchtende Tasten
     * @param {string | null} next.target worauf der Pfeil zeigt: Taste oder Regler wie 'b.low'
     */
    function show(next) {
      view = next;
      keys.light(view.lit);
      regulators.forEach((regulator, name) => {
        const [deck, control] = name.split('.');
        regulator.show(view.scene[deck][control]);
      });
      NAMES.forEach((name) => trains[name].show(view[name].beat));
    }

    /* ---------- Bewegung ---------- */

    let isMoving = false;
    function follow(value, target, speed, dt) {
      if (Math.abs(target - value) < 0.004) return target;
      isMoving = true;
      return approach(value, target, speed, dt);
    }

    function moveTrain(name, hop, dt) {
      const train = trains[name];
      const { height, air, isRunning } = view[name];
      train.rise = follow(train.rise ?? height, height, 9, dt);
      train.air = follow(train.air, air, 8, dt);
      train.size = follow(train.size, isRunning ? Math.min(1, height * 1.4) : 0, 8, dt);
      const roof = train.rise * parts.RISE;
      train.group.position.y = roof;
      train.elephant.root.position.set(ELEPHANT_X, roof + 0.02, parts.TRACKS[name]);
      train.elephant.show(train.air, train.size, hop);
      return roof;
    }

    /** Wer umsteigt, springt im Bogen von Dach zu Dach. */
    function moveGuests(roofs, dt) {
      crowd.figures.forEach((figure, index) => {
        const jump = jumps[index];
        const goal = view.guests[index].isOnB ? 1 : 0;
        if (jump.at === null) Object.assign(jump, { at: goal, from: goal, to: goal });
        if (jump.to !== goal) Object.assign(jump, { from: jump.at, to: goal, time: 0 });
        jump.time = Math.min(HOP.time, jump.time + dt);
        const share = isCalm ? 1 : jump.time / HOP.time;
        if (share < 1) isMoving = true;
        jump.at = jump.from + (jump.to - jump.from) * share * share * (3 - 2 * share);
        const arc = Math.sin(share * Math.PI) * HOP.height * Math.abs(jump.to - jump.from);
        figure.position.y = THREE.MathUtils.lerp(roofs.a, roofs.b, jump.at) + 0.02 + arc;
        figure.position.z = THREE.MathUtils.lerp(parts.TRACKS.a, parts.TRACKS.b, jump.at) - 0.12;
      });
    }

    const partOf = (name) => keys.capOf(name) ?? regulators.get(name)?.parts[0] ?? null;

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      if (!view) return false;
      time += dt;
      isMoving = false;
      const beat = view.a.isRunning || !view.b.isRunning ? view.a.beat : view.b.beat;
      const hop = view.mood === 'wait' ? 1 : Math.abs(Math.sin(beat * Math.PI));
      const roofs = { a: moveTrain('a', hop, dt), b: moveTrain('b', hop, dt) };
      const isDancing = crowd.update({ mood: view.mood, beat, isCheering: view.isCheering, energy: 0.7 }, dt);
      moveGuests(roofs, dt);
      // Zwei Elefanten lassen den ganzen Bahnhof wackeln.
      const rumble = view.mood === 'mud' && !isCalm ? RUMBLE : 0;
      root.position.set(Math.sin(time * 71) * rumble, Math.sin(time * 93) * rumble, 0);
      if (keys.update(dt)) isMoving = true;
      const isPointing = pointer.update(partOf(view.target), dt);
      stage.render(dt, Math.max(0, 1 - time / INTRO) ** 3);
      return isMoving || isDancing || isPointing || time < INTRO + 0.2 || stage.isMoving();
    }

    return {
      frame: stage.measure, render, show,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition einer Taste oder eines Reglers, für automatische Tests. */
      positionOf: (name) => stage.screenPosition(partOf(name)),
    };
  }

  Studio.createRailway = createRailway;
})();
