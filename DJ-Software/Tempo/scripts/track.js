/* Die Laufbahn in 3D: Zwei Läufer treten im Takt ihrer Songs auf und sind an einem Bein zusammengebunden. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { trackParts: parts, deskParts, approach } = Studio;

  const INTRO = 1.4;
  const KEY_LIFT = 0.36;
  const TENSION = { from: 0.06, to: 0.32 }; // Versatz in Schlägen, ab dem das Tuch spannt, und bis es ganz gespannt ist
  const NAMES = ['a', 'b'];
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  /** @param {{ onKey(name), onTempo(change) }} handlers `change` ist ein Anteil des ganzen Reglerwegs */
  function createTrack({ canvas, slot, isCalm, onChange, board, handlers }) {
    const root = new THREE.Group();
    const treadmill = parts.createTreadmill();
    const prints = parts.createMarkPrints();
    const marks = Object.fromEntries(NAMES.map((name) => [name, parts.createMarks(parts.LANES[name], prints)]));
    // A läuft hinten und ist vorn angebunden, B umgekehrt.
    const runners = { a: createState(parts.createRunner('a', 1)), b: createState(parts.createRunner('b', -1)) };
    const ribbon = parts.createRibbon(runners.a.tied.ankle, runners.b.tied.ankle);
    const keys = parts.createKeys();
    const stand = parts.createBoardStand(board);
    const fader = deskParts.createFader({ x: parts.TEMPO.x, z: parts.CONSOLE.z, length: parts.TEMPO.length, color: '#f08aa6', isAcross: true });
    fader.group.position.y = parts.CONSOLE.y;
    root.add(
      ...treadmill.bodies, ...treadmill.extras, marks.a.group, marks.b.group, runners.a.root, runners.b.root,
      ribbon.mesh, stand.group, fader.group, ...[...keys.values()].map((key) => key.root),
    );
    keys.forEach((key, name) => { key.cap.userData = { action: 'key', gesture: 'press', name }; });
    fader.parts.forEach((mesh) => { mesh.userData = { action: 'tempo', gesture: 'dial' }; });
    const pointer = Studio.createPointer(root, isCalm, 0.8);

    let view = null; // siehe show()
    let time = isCalm ? INTRO : 0;

    function createState(runner) {
      return { ...runner, stride: 0, wobble: 0, cheer: 0 };
    }

    const stage = Studio.createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange,
        onHover() {},
        onPress({ action, name }) {
          if (action !== 'key') return;
          keys.get(name).press = 1;
          handlers.onKey(name);
        },
        onDial(_, pixels, movement) { handlers.onTempo((stage.toPlane(root, movement).x / parts.TEMPO.length) * 2); },
      },
    });
    stage.show({
      root,
      bounds: { width: 17, depth: 7.6, height: 1.7, top: 4.1 },
      elevation: 23, azimuth: 16, // etwas von rechts, damit A nicht hinter B verschwindet
      targets: [...[...keys.values()].map((key) => key.cap), ...fader.parts],
      blockers: [...treadmill.bodies, stand.frame],
    });

    /**
     * @param {object} next
     * @param {{ beat, gridBeat, isRunning }} next.a, next.b Schlag des Songs und Schlag laut Raster
     * @param {number} next.phase Versatz von B in Schlägen, -0,5 bis 0,5
     * @param {boolean} next.isPair ob beide laufen
     * @param {boolean} next.isApart ob sie stolpern
     * @param {boolean} next.isCheering
     * @param {number} next.pitch Stellung des Tempo-Schiebers
     * @param {Set<string>} next.lit leuchtende Tasten
     * @param {string | null} next.target worauf der Pfeil zeigt: Taste, 'push' oder 'tempo'
     */
    function show(next) {
      view = next;
      keys.forEach((key, name) => { key.isOn = view.lit.has(name); });
      fader.show((view.pitch + 1) / 2);
      NAMES.forEach((name) => marks[name].show(view[name].gridBeat));
      stand.texture.needsUpdate = true;
    }

    /* ---------- Bewegung ---------- */

    let isMoving = false;
    function follow(value, target, speed, dt) {
      if (Math.abs(target - value) < 0.004) return target;
      isMoving = true;
      return approach(value, target, speed, dt);
    }

    /**
     * Bei ganzen Schlägen ist ein Fuß vorn auf dem Boden, abwechselnd links und rechts.
     * @param {number} angle Schlag mal π. Für B zählt der Versatz zu A, sonst würden ganze Schläge Unterschied das Tuch zerreißen.
     */
    function moveLegs({ tied, free }, angle, stride) {
      [[tied, 1], [free, -1]].forEach(([leg, side]) => {
        leg.hip.rotation.z = side * Math.cos(angle) * parts.LEG.swing * stride;
        // Das Knie beugt sich, während das Bein nach vorn schwingt.
        leg.knee.rotation.z = -Math.max(0, -side * Math.sin(angle)) * parts.LEG.knee * stride;
      });
    }

    function moveRunner(name, angle, dt) {
      const runner = runners[name];
      const { isRunning } = view[name];
      runner.stride = follow(runner.stride, isRunning ? 1 : 0, 9, dt);
      runner.wobble = follow(runner.wobble, view.isApart ? 1 : 0, 6, dt);
      runner.cheer = follow(runner.cheer, view.isCheering ? 1 : 0, 8, dt);
      const { stride, wobble, cheer } = runner;
      moveLegs(runner, angle, stride);
      // Mit gespreizten Beinen steht die Hüfte tiefer, dazwischen hebt der Läufer ab.
      const dip = (1 - Math.cos(parts.LEG.swing * Math.cos(angle) * stride)) * (parts.LEG.thigh + parts.LEG.shin);
      runner.root.position.y = -dip * parts.RUNNER.scale + Math.abs(Math.sin(angle)) * 0.16 * stride;
      const side = name === 'a' ? -1 : 1;
      const sway = isCalm ? 0.5 : Math.sin(angle * 0.7 + side);
      runner.figure.rotation.set(side * wobble * 0.28 * sway, 0, -0.12 * stride - wobble * 0.3 * Math.abs(sway));
      runner.arms.forEach(({ arm, forearm, side: armSide }) => {
        const swing = armSide * Math.cos(angle) * 0.8 * stride;
        const wave = isCalm ? 0 : Math.sin(angle * 1.3 + armSide) * 0.5;
        arm.rotation.z = swing * (1 - wobble) * (1 - cheer);
        arm.rotation.x = -armSide * (0.15 + wobble * (1.5 + wave) + cheer * (2.6 + wave * 0.3));
        forearm.rotation.z = 1.4 * stride * (1 - wobble) * (1 - cheer);
      });
    }

    function settleKeys(dt) {
      keys.forEach((key) => {
        key.press = follow(key.press, 0, 13, dt);
        key.material.emissiveIntensity = follow(key.material.emissiveIntensity, key.isOn ? 0.6 : 0, 14, dt);
        key.glow.material.opacity = key.material.emissiveIntensity * 0.9;
        key.cap.position.y = KEY_LIFT - Math.max(key.press * 0.24, key.isOn ? 0.12 : 0);
      });
    }

    function movePointer(dt) {
      const { target } = view;
      if (target === 'tempo') return pointer.update(fader.parts[0], dt);
      if (target === 'push') return pointer.update(keys.get('faster').cap, dt, { x: -0.55 });
      return pointer.update(keys.get(target)?.cap ?? null, dt);
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      if (!view) return false;
      time += dt;
      isMoving = false;
      const angleA = view.a.beat * Math.PI;
      moveRunner('a', angleA, dt);
      moveRunner('b', view.isPair ? angleA + view.phase * Math.PI : view.b.beat * Math.PI, dt);
      root.updateMatrixWorld();
      const tension = view.isPair ? clamp((Math.abs(view.phase) - TENSION.from) / (TENSION.to - TENSION.from), 0, 1) : 0;
      ribbon.connect(root, tension);
      settleKeys(dt);
      const isPointing = movePointer(dt);
      stage.render(dt, Math.max(0, 1 - time / INTRO) ** 3);
      return isMoving || isPointing || time < INTRO + 0.2 || stage.isMoving();
    }

    return {
      frame: stage.measure, render, show,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition einer Taste oder des Schiebers ('tempo'), für automatische Tests. */
      positionOf: (name) => stage.screenPosition(name === 'tempo' ? fader.parts[0] : keys.get(name).cap),
    };
  }

  Studio.createTrack = createTrack;
})();
