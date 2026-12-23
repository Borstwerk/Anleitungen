/*
 * Das Selbstspielklavier: Papier läuft über eine Leiste, und jeder Streifen drückt die Taste, über der er liegt.
 * Töne der Tonart stehen hoch und tragen ihren Namen, alle anderen Tasten sind versenkt.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, harmony, pianolaParts: parts, createStage, approach } = Studio;
  const { KEY, BAR_LENGTH, SPOOL_RADIUS, PAPER_MARGIN } = parts;
  const { EIGHTHS } = Studio.melody;
  const { degToRad } = THREE.MathUtils;

  const PLAY_KEY = { size: 1.5, lift: 0.44, dip: 0.26 };
  const TEMPO_PER_PIXEL = 0.35;
  const INTRO_DURATION = 1.2;
  const SURFACES = {
    white: { inKey: new THREE.Color('#f7ecd4'), outside: new THREE.Color('#8d7f74') },
    black: { inKey: new THREE.Color('#3a2434'), outside: new THREE.Color('#2b1a26') },
  };
  // Dieselben Farben wie die Streifen auf dem Papier.
  const GLOW = { major: '#f0a01c', minor: '#4d9cc9', diminished: '#e0687c', melody: '#ee5a24' };

  /** `isCalm` lässt Auftritt und Kamerabewegung weg, für reduzierte Bewegung. */
  function createPianola({ canvas, slot, range, tempoRange, handlers, isCalm }) {
    const paper = Studio.createPaperRoll(range, PAPER_MARGIN);
    let piano = null;
    let held = new Map(); // Ton → Farbe aus GLOW, solange die Taste unten ist
    let introTime = isCalm ? Infinity : 0;
    let isPlaying = false;

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial: (_, pixels) => handlers.onTempoDrag(pixels * TEMPO_PER_PIXEL),
        onPress({ action, note }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'note') handlers.onNote(note);
        },
      },
    });

    /* ---------- Aufbau ---------- */

    function build(layout) {
      const root = new THREE.Group();
      const body = parts.createCase(layout);
      const keys = range.keys.map((key) => parts.createPianoKey(key, range.whites));
      const spool = parts.createSpool(layout);
      const sheet = parts.createPaper(layout, paper.texture);
      const knob = kit.createKnob(layout.knob);
      knob.position.y += layout.panel;
      const playKey = kit.createPlayKey(PLAY_KEY.size);
      playKey.root.position.set(layout.play.x, layout.panel, layout.play.z);
      playKey.press = 0;
      playKey.cap.userData = { action: 'play', gesture: 'press' };
      knob.children.forEach((mesh) => { mesh.userData = { action: 'tempo', gesture: 'dial' }; });

      root.add(
        body, parts.createCasePrint(layout), parts.createBackPrint(layout), parts.createUnderside(layout),
        ...keys.map(({ pivot }) => pivot), sheet, parts.createReadingBar(layout), spool.group, knob, playKey.root,
      );
      // Die Bühne dreht um den Nullpunkt, deshalb das Gerät mittig setzen.
      const middle = (layout.front + layout.back) / 2;
      root.children.forEach((child) => { child.position.z -= middle; });
      return { layout, root, body, keys, spool, sheet, knob, playKey };
    }

    function frame() {
      const { width, height } = slot.getBoundingClientRect();
      if (!width) return;
      const isPortrait = width / height < 1;
      if (piano?.layout.isPortrait === isPortrait) {
        stage.measure();
        return;
      }
      piano = build(parts.createLayout(range, isPortrait));
      const { layout, root, body, keys, sheet, knob, playKey } = piano;
      stage.show({
        root,
        bounds: { width: layout.width, depth: layout.front - layout.back, height: 1.5, top: 3.6 },
        elevation: isPortrait ? 52 : 40,
        azimuth: isPortrait ? 0 : -20,
        targets: [...keys.map(({ cap }) => cap), playKey.cap, ...knob.children],
        blockers: [...body.children, sheet],
      });
    }

    /* ---------- Zustand von außen ---------- */

    function setSong({ key, chords, roll, tempo }) {
      piano.keys.forEach((pianoKey) => {
        const degree = harmony.degreeOf(key, pianoKey.note);
        pianoKey.isInKey = degree >= 0;
        pianoKey.label.mesh.visible = pianoKey.isInKey;
        if (pianoKey.isInKey) pianoKey.label.draw(key.degrees[degree].name, degree === 0);
      });
      paper.draw(roll, chords);
      const share = (tempo - tempoRange.min) / (tempoRange.max - tempoRange.min);
      piano.knob.rotation.y = degToRad(135 - share * 270);
    }

    /** @param {Map<number, keyof GLOW>} notes Töne, deren Tasten unten sein sollen */
    function hold(notes) {
      held = notes;
    }

    function setPlaying(value) {
      if (value !== isPlaying) piano.playKey.press = 1;
      isPlaying = value;
      piano.playKey.showPlaying(value);
    }

    /** Stelle im Song in Achteln. Sie liegt danach genau unter der Leiste. */
    function setPosition(eighth) {
      paper.setPosition(eighth);
      piano.spool.wheel.rotation.x = (eighth / EIGHTHS) * (BAR_LENGTH / SPOOL_RADIUS);
    }

    /* ---------- Bewegung ---------- */

    const glowColor = new THREE.Color();

    /** Bewegt eine Taste Richtung Ziel. Gibt zurück, ob sie noch unterwegs ist. */
    function moveKey(key, index, dt) {
      const color = held.get(key.note);
      const height = key.isInKey ? KEY.raised : KEY.sunken;
      const wave = Math.min(1, Math.max(0, introTime / INTRO_DURATION * 1.6 - (index / range.keys.length) * 0.6));
      const target = KEY.sunken + (height - KEY.sunken) * wave + (key.isBlack ? KEY.blackRise : 0);
      const pressTarget = color ? 1 : 0;
      const isMoving = Math.abs(target - key.level) + Math.abs(pressTarget - key.press) > 0.003 || wave < 1;
      key.level = isMoving ? approach(key.level, target, 9, dt) : target;
      key.press = isMoving ? approach(key.press, pressTarget, color ? 34 : 16, dt) : pressTarget;
      key.pivot.position.y = key.level;
      key.pivot.rotation.x = key.press * KEY.dip;

      const { inKey, outside } = key.isBlack ? SURFACES.black : SURFACES.white;
      key.surface.color.copy(key.isInKey ? inKey : outside);
      if (color) key.glowColor = GLOW[color];
      if (key.glowColor) key.surface.color.lerp(glowColor.set(key.glowColor), key.press * 0.92);
      return isMoving;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION + 0.4;
      introTime += dt;
      const { playKey, keys } = piano;
      playKey.press = approach(playKey.press, 0, 13, dt);
      playKey.cap.position.y = PLAY_KEY.lift - playKey.press * PLAY_KEY.dip;
      const movingKeys = keys.filter((key, index) => moveKey(key, index, dt));
      stage.render(dt, Math.max(0, 1 - introTime / 1.5) ** 3);
      return isOpening || movingKeys.length > 0 || playKey.press > 0.004 || stage.isMoving();
    }

    frame();

    return {
      frame, render, hold, setSong, setPlaying, setPosition,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition einer Taste, für automatische Tests. */
      keyScreenPosition(note) {
        const { cap, isBlack } = piano.keys.find((key) => key.note === note);
        return stage.screenPosition(cap, new THREE.Vector3(0, 0, isBlack ? 0.6 : 1.4));
      },
    };
  }

  Studio.createPianola = createPianola;
})();
