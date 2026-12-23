/*
 * Die Waschanlage: Das Gebiss fährt auf dem Band durch die Effekte der Gesangskette.
 * Es lässt sich ziehen, die Tasten schicken es direkt an eine Haltestelle.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, washParts: parts, washSteps, createStage, approach } = Studio;

  const PLAY_KEY = { lift: 0.44, dip: 0.26 };
  const KEY = { up: 0.46, down: 0.24 };
  const SPEED = { ride: 5, key: 14, mouth: 30, size: 16 };
  const DRAG = 0.0118; // Haltestellen pro Pixel
  const DRAG_REST = 0.4; // Sekunden ohne Bewegung, bis das Gebiss einrastet
  const HOP = 2.4; // Sprunghöhe zwischen zwei Bändern
  const RESTING_MOUTH = 0.32;
  const SWELL = 0.55; // wie stark ungleiche Lautstärke das Gebiss aufbläst
  const INTRO_DURATION = 1.5;
  const REST = 0.002;
  const LAST = washSteps.length - 1;
  const SILENT = { share: null, mouth: 0, level: 0.5, reduction: 0, isSharp: false, echoes: [0, 0] };

  const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
  const stepIndex = Object.fromEntries(washSteps.map(({ name }, index) => [name, index]));

  /**
   * @param {object} options
   * @param {object} options.handlers onChange, onPlay, onStep(index)
   * @param {boolean} options.isCalm lässt Auftritt und Übergänge weg, für reduzierte Bewegung
   */
  function createWashingLine({ canvas, slot, handlers, isCalm }) {
    let machine = null;
    let step = 0;
    let columns = [];
    let isPlaying = false;
    let sound = SILENT;
    let clock = 0;
    let introTime = isCalm ? Infinity : 0;
    let drag = null; // { position, idle }
    const shown = { position: 0, mouth: RESTING_MOUTH, size: 1 };

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial: (_, pixels) => carry(pixels * DRAG),
        onPress({ action, index }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'step') handlers.onStep(index);
        },
      },
    });

    function carry(distance) {
      const position = clamp((drag?.position ?? step) + distance, 0, LAST);
      drag = { position, idle: 0 };
      if (Math.round(position) !== step) handlers.onStep(Math.round(position));
    }

    function build(layout) {
      const root = new THREE.Group();
      const deck = new THREE.Group();
      deck.position.z = -(layout.front + layout.back) / 2;
      root.add(deck);
      const body = parts.createCase(layout);
      const belts = layout.belts.map(parts.createBelt);
      const singer = parts.createSinger(layout.singerScale);
      const echoes = layout.echoes.map(parts.createEcho);
      const washers = parts.createWashers(layout);
      const strip = parts.createStrip(layout);
      const keys = parts.createStepKeys(layout);
      const playKey = kit.createPlayKey(layout.keySize);
      playKey.root.position.set(layout.play.x, 0, layout.play.z);
      playKey.cap.userData = { action: 'play', gesture: 'press' };
      playKey.press = 0;
      deck.add(
        body, parts.createCasePrint(layout), parts.createBackPrint(layout), parts.createUnderside(layout), ...belts.map(({ group }) => group),
        singer.carrier, ...echoes.map(({ carrier }) => carrier), ...washers.filter(Boolean).map(({ group }) => group), strip.group,
        ...[...keys, playKey].map((key) => key.root),
      );
      return {
        layout, root, body, belts, singer, echoes, washers, strip, keys, playKey,
        targets: [...keys.map((key) => key.cap), playKey.cap, ...singer.touchable],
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
      machine.strip.draw(columns);
      machine.playKey.showPlaying(isPlaying);
      stage.show({
        root: machine.root,
        bounds: { width: layout.width + 0.2, depth: layout.front - layout.back, height: 1.5, top: 3.7 },
        elevation: isPortrait ? 42 : 27,
        azimuth: isPortrait ? 8 : 14,
        targets: machine.targets,
        blockers: machine.body.children,
      });
    }

    /* ---------- Zustand von außen ---------- */

    function setStep(next) { step = next; }

    /** @param {number[]} next Ausschläge der aktuellen Fassung */
    function setStrip(next) {
      columns = next;
      machine?.strip.draw(columns);
    }

    /** @param {typeof SILENT} next was gerade zu hören ist */
    function setSound(next) { sound = next; }

    function setPlaying(value) {
      if (value !== isPlaying) machine.playKey.press = 1;
      isPlaying = value;
      if (!value) sound = SILENT;
      machine.playKey.showPlaying(value);
    }

    /* ---------- Bewegung ---------- */

    let motion = 0;
    function ease(value, target, speed, dt) {
      const next = isCalm ? target : approach(value, target, speed, dt);
      motion = Math.max(motion, Math.abs(target - next));
      return next;
    }

    function settleDrag(dt) {
      if (!drag) return;
      drag.idle += dt;
      if (drag.idle > DRAG_REST) drag = null;
      motion = 1; // weiterzeichnen, bis das Gebiss eingerastet ist
    }

    /** Ort zwischen zwei Haltestellen. Liegen sie auf verschiedenen Bändern, springt das Gebiss. */
    function placeAt(position) {
      const { stops } = machine.layout;
      const from = stops[Math.floor(position)];
      const to = stops[Math.ceil(position)];
      const share = position % 1;
      return {
        x: from.x + (to.x - from.x) * share, z: from.z + (to.z - from.z) * share,
        y: from.z === to.z ? 0 : Math.sin(share * Math.PI) * HOP,
      };
    }

    /** Wie weit ein Effekt schon gewirkt hat: 0 davor, 1 an seiner Haltestelle und dahinter. */
    const washedBy = (name) => clamp((shown.position - stepIndex[name] + 0.6) / 0.5, 0, 1);

    function moveSinger(dt) {
      const { singer, belts, echoes } = machine;
      shown.position = ease(shown.position, drag?.position ?? step, SPEED.ride, dt);
      shown.mouth = ease(shown.mouth, isPlaying ? sound.mouth : RESTING_MOUTH, SPEED.mouth, dt);
      const unevenness = 1 - washedBy('compressor');
      shown.size = ease(shown.size, 1 + (sound.level - 0.5) * SWELL * unevenness, SPEED.size, dt);
      belts.forEach((belt) => belt.scroll(shown.position * 2));
      singer.place(placeAt(shown.position), shown.size);
      singer.setMouth(shown.mouth);
      singer.windUp.rotation.z = isPlaying ? -clock * 2.4 : 0;
      singer.setDirt({
        mud: 1 - washedBy('highpass'), film: 1 - washedBy('eq'), spikes: 1 - washedBy('deesser'), isStinging: sound.isSharp,
      });
      singer.setFoam(washedBy('reverb'), clock);
      echoes.forEach((echo, index) => {
        echo.setAmount(washedBy('delay'));
        echo.setMouth(isPlaying ? sound.echoes[index] : RESTING_MOUTH);
      });
    }

    function moveWashers(dt) {
      machine.washers.forEach((washer, index) => {
        const isHere = Math.abs(shown.position - index) < 0.45;
        washer?.move({ ...sound, dt, clock, work: isPlaying && isHere && !isCalm ? 1 : 0 });
      });
      machine.strip.point(isPlaying ? sound.share : null);
    }

    function moveKeys(dt) {
      const { keys, playKey } = machine;
      keys.forEach((key, index) => {
        key.level = ease(key.level, index === step ? 1 : 0, SPEED.key, dt);
        key.cap.position.y = KEY.up + (KEY.down - KEY.up) * key.level;
        key.material.emissiveIntensity = 0.2 * key.level;
        key.glow.material.opacity = 0.3 * key.level;
        key.lamp.material.emissiveIntensity = index && index <= step ? 2.2 : 0; // Lampe: Effekt ist an
      });
      playKey.press = ease(playKey.press, 0, 13, dt);
      playKey.cap.position.y = PLAY_KEY.lift - playKey.press * PLAY_KEY.dip;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      clock += dt;
      motion = 0;
      settleDrag(dt);
      moveSinger(dt);
      moveWashers(dt);
      moveKeys(dt);
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setStep, setStrip, setSound, setPlaying,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(kind, index = 0) {
        const { playKey, keys, singer } = machine;
        return stage.screenPosition({ play: playKey.cap, step: keys[index]?.cap, singer: singer.touchable[0] }[kind]);
      },
    };
  }

  Studio.createWashingLine = createWashingLine;
})();
