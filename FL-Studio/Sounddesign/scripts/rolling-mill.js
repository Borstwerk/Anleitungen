/*
 * Das Klangwalzwerk: Drei Kurvenscheiben formen ein Band, die Walze (Filter) glättet es,
 * die Backen (Hüllkurve) lassen es mal hoch, mal flach durch.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, millParts: parts, parameters, createStage, approach, patchRules } = Studio;
  const { LANE, ROLLER, JAW, FADER } = parts;
  const { PARAMETERS, toPosition } = parameters;
  const { degToRad } = THREE.MathUtils;

  const PLAY_KEY = { size: 1.4, lift: 0.44, dip: 0.26 };
  const POSITION_PER_PIXEL = 1 / 260;
  const KNOB_RADIUS = 0.58;
  const INTRO_DURATION = 1.5;
  const SPENT_CAM = new THREE.Color('#5d7f92'); // Oszillator ohne Anteil

  /**
   * @param {object} options
   * @param {object} options.ribbon Klangband aus sound-ribbon.js, wird von der Seite bewegt
   * @param {boolean} options.isCalm lässt Auftritt und Kamerabewegung weg, für reduzierte Bewegung
   */
  function createRollingMill({ canvas, slot, ribbon, handlers, isCalm }) {
    let mill = null;
    let patch = null;
    let introTime = isCalm ? Infinity : 0;
    let isPlaying = false;

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial: ({ name }, pixels) => handlers.onTurn(name, pixels * POSITION_PER_PIXEL),
        onPress({ action, index }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'wave') handlers.onWave(index);
          if (action === 'lfoTarget') handlers.onLfoTarget();
        },
      },
    });

    /* ---------- Aufbau ---------- */

    function build(layout) {
      const root = new THREE.Group();
      const body = parts.createCase(layout);
      const cams = layout.cams.map(parts.createCam);
      const roller = parts.createRoller(layout);
      const jaws = parts.createJaws(layout);
      const faders = parts.ENVELOPE.map((name) => parts.createFader(name, layout.faders[name]));
      const lfo = parts.createLfoWheel(layout.lfo);
      const band = parts.createBand(layout);
      const knobs = Object.entries(layout.knobs).map(([name, place]) => {
        const group = kit.createKnob({ ...place, radius: KNOB_RADIUS });
        group.children.forEach((mesh) => { mesh.userData = { action: 'parameter', name, gesture: 'dial' }; });
        return { name, group };
      });
      const playKey = kit.createPlayKey(PLAY_KEY.size);
      playKey.root.position.set(layout.play.x, 0, layout.play.z);
      playKey.press = 0;
      playKey.cap.userData = { action: 'play', gesture: 'press' };

      root.add(
        body, parts.createCasePrint(layout), parts.createBackPrint(layout), parts.createUnderside(layout),
        ...cams.map(({ group }) => group), roller, jaws.upper, jaws.lower, ...faders.map(({ group }) => group),
        ...knobs.map(({ group }) => group), lfo.group, band.mesh, playKey.root,
      );
      // Die Bühne dreht um den Nullpunkt, deshalb das Gerät mittig setzen.
      const middle = (layout.front + layout.back) / 2;
      root.children.forEach((child) => { child.position.z -= middle; });
      return { layout, root, body, cams, roller, jaws, faders, knobs, lfo, band, playKey };
    }

    function frame() {
      const { width, height } = slot.getBoundingClientRect();
      if (!width) return;
      const isPortrait = width / height < 1;
      if (mill?.layout.isPortrait === isPortrait) {
        stage.measure();
        return;
      }
      mill = build(parts.createLayout(isPortrait));
      const { layout, root, body, cams, roller, faders, knobs, lfo, band, playKey } = mill;
      if (patch) showPatch();
      band.draw(ribbon.heights);
      stage.show({
        root,
        bounds: { width: layout.width + 0.6, depth: layout.front - layout.back, height: 1.5, top: 3.6 },
        elevation: isPortrait ? 50 : 40,
        azimuth: isPortrait ? 0 : -16,
        targets: [
          ...cams.map(({ disc }) => disc), ...roller.children, ...faders.flatMap(({ cap, line }) => [cap, line]),
          ...knobs.flatMap(({ group }) => group.children), lfo.disc, lfo.pin, playKey.cap,
        ],
        blockers: body.children,
      });
    }

    /* ---------- Zustand von außen ---------- */

    function setPatch(next) {
      patch = next;
      showPatch();
    }

    /** Stellt alle Bedienteile so, wie der Klang eingestellt ist. */
    function showPatch() {
      const shares = patchRules.sharesOf(patch);
      mill.cams.forEach((cam, index) => {
        const { wave } = patch.oscillators[index];
        if (cam.wave !== wave) {
          cam.disc.geometry.dispose();
          cam.disc.geometry = parts.createCamGeometry(wave);
          cam.wave = wave;
        }
        const strength = Math.min(1, shares[index] * 2);
        cam.surface.color.set(parts.CAM_COLORS[index]);
        if (strength < 0.02) cam.surface.color.copy(SPENT_CAM);
        cam.disc.scale.setScalar(0.72 + 0.28 * strength);
      });
      const positionOf = (name) => toPosition(PARAMETERS[name], patch[name]);
      mill.knobs.forEach(({ name, group }) => { group.rotation.y = degToRad(135 - positionOf(name) * 270); });
      mill.faders.forEach(({ name, cap, line }) => {
        cap.position.z = line.position.z = (0.5 - positionOf(name)) * FADER.travel;
      });
      mill.lfo.pin.position.x = patch.lfoTarget === 'none' ? 0 : (patch.lfoDepth / 100) * parts.PIN_REACH;
    }

    function setPlaying(value) {
      if (value !== isPlaying) mill.playKey.press = 1;
      isPlaying = value;
      mill.playKey.showPlaying(value);
    }

    /* ---------- Bewegung ---------- */

    function moveMachine() {
      const { cutoff, level, turn, drift, lfoTurn } = ribbon.state();
      const opening = toPosition(PARAMETERS.cutoff, cutoff);
      mill.roller.position.y = LANE.y + ROLLER.low + (ROLLER.high - ROLLER.low) * opening;
      mill.roller.children[0].rotation.z = -turn * 2;
      const gap = JAW.closed + JAW.travel * level;
      mill.jaws.upper.position.y = LANE.y + gap + JAW.height;
      mill.jaws.lower.position.y = LANE.y - gap;
      mill.cams.forEach(({ disc }, index) => {
        disc.rotation.y = -(turn * 2 ** (patch.oscillators[index].coarse / 12) + drift[index]) * Math.PI * 2;
      });
      mill.lfo.wheel.rotation.y = -lfoTurn * Math.PI * 2;
      mill.band.draw(ribbon.heights);
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      const { playKey } = mill;
      playKey.press = approach(playKey.press, 0, 13, dt);
      playKey.cap.position.y = PLAY_KEY.lift - playKey.press * PLAY_KEY.dip;
      moveMachine();
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || playKey.press > 0.004 || stage.isMoving();
    }

    frame();

    return {
      frame, render, setPatch, setPlaying,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(name) {
        const { cams, roller, knobs, faders, lfo, playKey } = mill;
        const part = {
          roller: roller.children[2], lfo: lfo.pin, play: playKey.cap,
          ...Object.fromEntries(cams.map(({ disc }, index) => [`cam${index}`, disc])),
          ...Object.fromEntries(knobs.map(({ name: knob, group }) => [knob, group.children[0]])),
          ...Object.fromEntries(faders.map(({ name: fader, cap }) => [fader, cap])),
        }[name];
        return stage.screenPosition(part, new THREE.Vector3(name.startsWith('cam') ? 0.3 : 0, 0, 0));
      },
    };
  }

  Studio.createRollingMill = createRollingMill;
})();
