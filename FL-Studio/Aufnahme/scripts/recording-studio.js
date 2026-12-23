/*
 * Das Aufnahmestudio: Das Gebiss singt, das Mikrofon hört zu, die Nadel schreibt mit.
 * Gebiss und Gain-Knopf lassen sich ziehen, Schaumstoff und Popschutz schalten.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, booth, studioParts: parts, createDentures, createStage, approach } = Studio;
  const { degToRad } = THREE.MathUtils;

  const PLAY_KEY = { size: 1.5, lift: 0.44, dip: 0.26 };
  const KEY = { up: 0.46, down: 0.24 };
  const SPEED = { slide: 12, key: 14, foam: 6, mouth: 30 };
  const FOAM_LIFT = 4.4;
  const FILTER_FOLDED = -1.35;
  const NEEDLE_RATE = 11; // Schwünge pro Sekunde, langsamer als der Ton, damit man sie sieht
  const DRAG = { share: 0.005, gain: 0.16 }; // pro Pixel
  const INTRO_DURATION = 1.5;
  const REST = 0.002;

  /**
   * @param {object} options
   * @param {object} options.handlers onChange, onPlay, onToggle(name), onDistance(delta), onGain(delta)
   * @param {boolean} options.isCalm lässt Auftritt und Übergänge weg, für reduzierte Bewegung
   */
  function createRecordingStudio({ canvas, slot, handlers, isCalm }) {
    let machine = null;
    let settings = booth.GOOD;
    let columns = [];
    let isPlaying = false;
    let sound = { share: null, mouth: 0, level: 0, isClipped: false };
    let clock = 0;
    let introTime = isCalm ? Infinity : 0;
    // Gezeigte Werte laufen den Einstellungen nach.
    const shown = { share: parts.distanceToShare(settings.distance), gain: settings.gain, foam: 1, filter: 1, mouth: 0 };

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial({ action }, pixels) {
          if (action === 'gain') handlers.onGain(pixels * DRAG.gain);
          if (action === 'distance') handlers.onDistance(-pixels * DRAG.share);
        },
        onPress({ action, name }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'toggle') handlers.onToggle(name);
        },
      },
    });

    function build(layout) {
      const root = new THREE.Group();
      const deck = new THREE.Group();
      deck.position.z = -(layout.front + layout.back) / 2;
      root.add(deck);
      const body = parts.createCase(layout);
      const wall = parts.createWall(layout);
      const singer = createDentures();
      singer.touchable.forEach((mesh) => { mesh.userData = { action: 'distance', gesture: 'dial' }; });
      singer.group.position.z = layout.rail.z;
      const popFilter = parts.createPopFilter(layout);
      const writer = parts.createWriter(layout);
      const keys = parts.createSwitchKeys(layout);
      const knob = kit.createKnob({ ...layout.gain, radius: 0.72 });
      knob.children.forEach((mesh) => { mesh.userData = { action: 'gain', gesture: 'dial' }; });
      const playKey = kit.createPlayKey(PLAY_KEY.size);
      playKey.root.position.set(layout.play.x, 0, layout.play.z);
      playKey.cap.userData = { action: 'play', gesture: 'press' };
      playKey.press = 0;
      deck.add(
        body, parts.createCasePrint(layout), parts.createBackPrint(layout), parts.createUnderside(layout), wall.group, parts.createRail(layout),
        singer.group, parts.createMicrophone(layout), popFilter.group, parts.createCable(layout), writer.group, knob,
        ...[...keys, playKey].map((key) => key.root),
      );
      return {
        layout, root, body, wall, singer, popFilter, writer, keys, knob, playKey,
        targets: [...keys.map((key) => key.cap), playKey.cap, ...knob.children, ...singer.touchable],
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
      if (columns.length) machine.writer.draw(columns);
      machine.playKey.showPlaying(isPlaying);
      stage.show({
        root: machine.root,
        bounds: { width: layout.width + 0.2, depth: layout.front - layout.back, height: 1.5, top: isPortrait ? 2.6 : 2.9 },
        elevation: isPortrait ? 46 : 29,
        azimuth: isPortrait ? 8 : 16,
        targets: machine.targets,
        blockers: machine.body.children,
      });
    }

    /* ---------- Zustand von außen ---------- */

    function setSettings(next) { settings = next; }

    /** @param {number[]} next Ausschläge der Aufnahme, je Spalte des Papiers */
    function setStrip(next) {
      columns = next;
      machine?.writer.draw(columns);
    }

    /** @param {{ share: number | null, mouth, level, isClipped }} next hörbare Stelle, Mundöffnung und Pegel */
    function setSound(next) { sound = next; }

    function setPlaying(value) {
      if (value !== isPlaying) machine.playKey.press = 1;
      isPlaying = value;
      machine.playKey.showPlaying(value);
    }

    /* ---------- Bewegung ---------- */

    let motion = 0;
    function ease(value, target, speed, dt) {
      const next = isCalm ? target : approach(value, target, speed, dt);
      motion = Math.max(motion, Math.abs(target - next));
      return next;
    }

    function moveSinger(dt) {
      const { singer, layout: { rail } } = machine;
      shown.share = ease(shown.share, parts.distanceToShare(settings.distance), SPEED.slide, dt);
      shown.mouth = ease(shown.mouth, isPlaying ? sound.mouth : 0.32, SPEED.mouth, dt);
      singer.group.position.x = rail.near + (rail.far - rail.near) * shown.share;
      singer.setMouth(shown.mouth);
      singer.windUp.rotation.z = isPlaying ? -clock * 2.4 : 0;
    }

    function moveRoom(dt) {
      const { wall, popFilter } = machine;
      shown.foam = ease(shown.foam, settings.hasFoam ? 1 : 0, SPEED.foam, dt);
      shown.filter = ease(shown.filter, settings.hasFilter ? 1 : 0, SPEED.foam, dt);
      wall.foam.position.y = (1 - shown.foam) * FOAM_LIFT;
      wall.foam.scale.setScalar(Math.max(shown.foam, 0.001));
      wall.foam.visible = shown.foam > 0.02;
      popFilter.hinge.rotation.x = (1 - shown.filter) * FILTER_FOLDED;
    }

    function moveWriter() {
      const { writer } = machine;
      writer.scroll(isPlaying ? sound.share : null);
      writer.point(isPlaying ? sound.level * Math.sin(clock * NEEDLE_RATE * Math.PI * 2) : 0);
      writer.lamp.material.emissiveIntensity = isPlaying && sound.isClipped ? 2.6 : 0;
    }

    function moveControls(dt) {
      const { keys, knob, playKey } = machine;
      const { min, max } = booth.LIMITS.gain;
      shown.gain = ease(shown.gain, settings.gain, SPEED.slide, dt);
      knob.rotation.y = degToRad(135 - ((shown.gain - min) / (max - min)) * 270);
      const states = { foam: settings.hasFoam, filter: settings.hasFilter };
      keys.forEach((key) => {
        key.level = ease(key.level, states[key.name] ? 1 : 0, SPEED.key, dt);
        key.cap.position.y = KEY.up + (KEY.down - KEY.up) * key.level;
        key.material.emissiveIntensity = 0.2 * key.level;
        key.glow.material.opacity = 0.3 * key.level;
        key.lamp.material.emissiveIntensity = 2.2 * key.level;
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
      moveSinger(dt);
      moveRoom(dt);
      moveWriter();
      moveControls(dt);
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setSettings, setStrip, setSound, setPlaying,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(kind, index = 0) {
        const { playKey, keys, knob, singer } = machine;
        return stage.screenPosition({ play: playKey.cap, toggle: keys[index]?.cap, gain: knob.children[0], singer: singer.touchable[0] }[kind]);
      },
    };
  }

  Studio.createRecordingStudio = createRecordingStudio;
})();
