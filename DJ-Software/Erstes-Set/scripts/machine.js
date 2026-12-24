/* Die Tonbandmaschine in 3D: Spulen drehen sich, das Band wandert, die Nadel zappelt, und die Augen schauen dorthin, wo du gebraucht wirst. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { machineParts, approach } = Studio;
  const { PANEL, KEYS } = machineParts;

  const INTRO = 1.4;
  const SETTLED = 0.002;
  const TAPE_SPEED = { play: 2.2, rewind: -14, idle: 0 }; // Einheiten je Sekunde
  const NEEDLE = { rise: 28, fall: 7 };
  const DIAL_PIXELS = 220; // Weg der Maus für den ganzen Regler
  const LOOKS = { rec: { x: -0.5, y: -0.9 }, music: { x: -0.25, y: -1 }, change: { x: 0, y: -1 }, loop: { x: 0.25, y: -1 }, stop: { x: 0.5, y: -0.9 }, level: { x: 0.8, y: -0.6 } };
  const REST = { x: 0, y: -0.15 };

  /** @param {{ onKey(name), onLevel(change) }} handlers */
  function createMachineDevice({ canvas, slot, isCalm, onChange, handlers }) {
    const root = new THREE.Group();
    const panel = machineParts.createPanel();
    const reels = [-1, 1].map((side) => ({ side, ...machineParts.createReel(side), tape: machineParts.createTape(side) }));
    const meter = machineParts.createMeter();
    const level = machineParts.createLevelKnob();
    const keys = Studio.createKeyRow(KEYS, { size: 1.12, y: 0, z: 1.15 });
    panel.add(...reels.flatMap((reel) => [reel.root, reel.tape.mesh]));
    level.grips.forEach((grip) => { grip.userData = { action: 'level', gesture: 'dial' }; });
    root.add(machineParts.createCase(), panel, meter.root, level.print, level.root, ...keys.roots);
    const pointer = Studio.createPointer(root, isCalm, 0.8, -0.45);

    let view = null; // siehe show()
    let time = isCalm ? INTRO : 0;
    let speed = 0;
    let needle = 0;
    let lamp = 0;
    let wide = 1;
    const look = { ...REST };

    const stage = Studio.createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange,
        onHover() {},
        onDial: (_target, distance) => handlers.onLevel(distance / DIAL_PIXELS),
        onPress({ name }) {
          if (!name) return;
          keys.push(name);
          handlers.onKey(name);
        },
      },
    });
    stage.show({
      root,
      bounds: { width: 11.8, depth: 4.6, height: 1, top: PANEL.height + 0.1 },
      elevation: 20, azimuth: 0,
      targets: [...keys.caps, ...level.grips], blockers: [],
    });

    /**
     * @param {object} next
     * @param {{ seconds: number, color: string }[][]} next.reels Stücke auf der linken und der rechten Spule, von innen nach außen
     * @param {string} next.tapeColor Farbe des Bands hinter den Köpfen
     * @param {'play' | 'rewind' | 'idle'} next.motion
     * @param {number} next.needle Ausschlag, 0 bis 1
     * @param {boolean} next.isRecording
     * @param {boolean} next.isShocked Es ist still, obwohl es nicht still sein soll.
     * @param {number} next.level Stellung des Reglers, 0 bis 1
     * @param {Set<string>} next.lit leuchtende Tasten
     * @param {string | null} next.target Teil, auf das der Pfeil zeigt
     */
    function show(next) {
      view = next;
      keys.light(next.lit);
      level.setLevel(next.level);
    }

    let isMoving = false;
    function follow(value, target, pace, dt) {
      if (isCalm || Math.abs(target - value) < SETTLED) return target;
      isMoving = true;
      return approach(value, target, pace, dt);
    }

    function moveReels(dt) {
      speed = follow(speed, isCalm ? 0 : TAPE_SPEED[view.motion], 5, dt);
      const goal = LOOKS[view.target] ?? REST;
      look.x = follow(look.x, goal.x, 8, dt);
      look.y = follow(look.y, goal.y, 8, dt);
      wide = follow(wide, view.isShocked ? 0.6 : 1, 10, dt);
      reels.forEach((reel, index) => {
        const radius = reel.setTape(view.reels[index]);
        reel.tape.setRadius(radius);
        reel.spinner.rotation.z += (speed / radius) * dt; // links herum, wie bei echten Maschinen das Band von außen kommt
        reel.setLook(look, wide);
      });
      reels[1].tape.setColor(view.tapeColor);
      if (Math.abs(speed) > SETTLED) isMoving = true;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      if (!view) return false;
      time += dt;
      isMoving = false;
      moveReels(dt);
      needle = follow(needle, view.needle, view.needle > needle ? NEEDLE.rise : NEEDLE.fall, dt);
      lamp = follow(lamp, view.isRecording ? 1.6 : 0, 12, dt);
      meter.setNeedle(needle);
      meter.setLamp(lamp);
      const areKeysMoving = keys.update(dt);
      const target = view.target === 'level' ? level.root : keys.capOf(view.target);
      const isPointing = pointer.update(target, dt, view.target === 'level' ? { y: 0.6 } : {});
      stage.render(dt, Math.max(0, 1 - time / INTRO) ** 3);
      return isMoving || areKeysMoving || isPointing || time < INTRO + 0.2 || stage.isMoving();
    }

    return {
      frame: stage.measure, render, show,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition einer Taste oder des Reglers, für automatische Tests. */
      positionOf: (name) => stage.screenPosition(name === 'level' ? level.grips[0] : keys.capOf(name)),
    };
  }

  Studio.createMachineDevice = createMachineDevice;
})();
