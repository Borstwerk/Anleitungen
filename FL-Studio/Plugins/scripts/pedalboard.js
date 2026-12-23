/* Das Pedalbrett in 3D: antippen weckt oder schläfert ein, ziehen steckt um, der Knopf stellt den Effekt ein. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, boardParts: parts, pedals, createStage, approach } = Studio;

  const PLAY_KEY = { lift: 0.44, dip: 0.26 };
  const KEY = { up: 0.46, down: 0.24 };
  const SPEED = { slide: 9, wake: 8, key: 14, level: 24 };
  const KNOB = 0.006; // Reglerweg pro Pixel
  const LIFT = 0.9; // so hoch hängt ein Pedal beim Umstecken
  const INTRO_DURATION = 1.5;
  const REST = 0.002;
  const SILENT = { input: 0, output: 0, levels: {}, beat: null };
  const colorOf = Object.fromEntries(pedals.map(({ name, color }) => [name, color]));

  /**
   * @param {object} options
   * @param {object} options.handlers onChange, onPlay, onSource(name), onToggle(name), onMove(name, index), onAmount(name, change)
   * @param {boolean} options.isCalm lässt Auftritt und Übergänge weg, für reduzierte Bewegung
   */
  function createPedalboard({ canvas, slot, handlers, isCalm }) {
    let machine = null;
    let order = [];
    let source = 'arpeggio';
    let isPlaying = false;
    let sound = SILENT;
    let clock = 0;
    let introTime = isCalm ? Infinity : 0;
    let drag = null; // { name, x, z }

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial({ action, name }, pixels, move) {
          if (action === 'amount') handlers.onAmount(name, pixels * KNOB);
          if (action === 'pedal') carry(name, move);
        },
        onRelease() { drag = null; },
        onPress({ action, name }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'source') handlers.onSource(name);
          if (action === 'pedal') handlers.onToggle(name);
        },
      },
    });

    /* ---------- Umstecken ---------- */

    function carry(name, move) {
      const { slots } = machine.layout;
      const index = order.findIndex((entry) => entry.name === name);
      drag ??= { name, ...slots[index] };
      const { x, z } = stage.toPlane(machine.deck, move);
      drag.x += x;
      drag.z += z;
      const distances = slots.map((place) => Math.hypot(place.x - drag.x, place.z - drag.z));
      const nearest = distances.indexOf(Math.min(...distances));
      if (nearest !== index) handlers.onMove(name, nearest);
    }

    /* ---------- Aufbau ---------- */

    function build(layout) {
      const root = new THREE.Group();
      const deck = new THREE.Group();
      deck.position.z = -(layout.front + layout.back) / 2;
      root.add(deck);
      const body = parts.createCase(layout);
      const figures = pedals.map((pedal) => ({ ...parts.createPedal(pedal), awake: 0, lift: 0, level: 0 }));
      figures.forEach(({ name, group }) => {
        const { x, z } = layout.slots[Math.max(0, order.findIndex((entry) => entry.name === name))];
        group.position.set(x, 0, z);
      });
      const cables = parts.createCables(layout);
      const singer = parts.createSourceFigures(layout);
      const horn = parts.createHorn(layout);
      const sourceKeys = parts.createSourceKeys(layout);
      const playKey = kit.createPlayKey(layout.keySize);
      playKey.root.position.set(layout.play.x, 0, layout.play.z);
      playKey.cap.userData = { action: 'play', gesture: 'press' };
      playKey.press = 0;
      deck.add(...[
        body, parts.createCasePrint(layout), parts.createBackPrint(layout), parts.createUnderside(layout), ...figures.map(({ group }) => group),
        ...cables.map((cable) => cable?.group), singer?.group, horn?.group, ...[...sourceKeys, playKey].map((key) => key.root),
      ].filter(Boolean));
      return {
        layout, root, deck, body, figures, cables, singer, horn, sourceKeys, playKey,
        targets: [...sourceKeys.map((key) => key.cap), playKey.cap, ...figures.flatMap(({ targets }) => targets)],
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
      machine.playKey.showPlaying(isPlaying);
      machine.singer?.show(source);
      stage.show({
        root: machine.root,
        bounds: { width: layout.width + 0.2, depth: layout.front - layout.back, height: 1.45, top: 2.9 },
        elevation: isPortrait ? 44 : 33,
        azimuth: isPortrait ? 6 : 13,
        targets: machine.targets,
        blockers: machine.body.children,
      });
    }

    /* ---------- Zustand von außen ---------- */

    /** @param {{ name: string, isAwake: boolean, amount: number }[]} next Pedale von vorn nach hinten */
    function setOrder(next) { order = next; }

    function setSource(name) {
      source = name;
      machine?.singer?.show(name);
    }

    /** @param {typeof SILENT} next Pegel an Eingang, Ausgang und hinter jedem Pedal, dazu die Lage im Stotterraster */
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

    function movePedals(dt) {
      machine.figures.forEach((figure) => {
        const { name, group, animal, lamp } = figure;
        const index = order.findIndex((entry) => entry.name === name);
        const { isAwake, amount } = order[index];
        const isCarried = drag?.name === name;
        const home = isCarried ? drag : machine.layout.slots[index];
        const speed = isCarried ? 40 : SPEED.slide;
        const distance = Math.hypot(home.x - group.position.x, home.z - group.position.z);
        group.position.x = ease(group.position.x, home.x, speed, dt);
        group.position.z = ease(group.position.z, home.z, speed, dt);
        figure.lift = ease(figure.lift, isCarried ? LIFT : Math.min(distance * 0.3, 0.6), 12, dt); // Ausweichende hüpfen übereinander
        group.position.y = figure.lift;
        figure.awake = ease(figure.awake, isAwake ? 1 : 0, SPEED.wake, dt);
        figure.level = ease(figure.level, sound.levels[name] ?? 0, SPEED.level, dt);
        figure.turnKnob(amount);
        lamp.material.emissiveIntensity = figure.awake * 2.2;
        animal.setAwake(figure.awake);
        animal.move({ level: figure.level, amount, awake: figure.awake, clock, beat: sound.beat });
      });
    }

    function moveCables() {
      const { cables, singer, horn } = machine;
      let color = kit.COLORS.ink;
      let level = sound.input;
      cables.forEach((cable, index) => {
        const before = order[index - 1];
        if (before?.isAwake) {
          color = colorOf[before.name];
          level = sound.levels[before.name] ?? 0;
        }
        cable?.flow({ clock, level: isPlaying ? Math.max(level, 0.05) : 0, color });
      });
      singer?.move(isPlaying ? sound.input : 0.2);
      horn?.move(isPlaying ? sound.output : 0);
    }

    function moveKeys(dt) {
      const { sourceKeys, playKey } = machine;
      sourceKeys.forEach((key) => {
        key.level = ease(key.level, key.name === source ? 1 : 0, SPEED.key, dt);
        key.cap.position.y = KEY.up + (KEY.down - KEY.up) * key.level;
        key.material.emissiveIntensity = 0.25 * key.level;
        key.glow.material.opacity = 0.3 * key.level;
      });
      playKey.press = ease(playKey.press, 0, 13, dt);
      playKey.cap.position.y = PLAY_KEY.lift - playKey.press * PLAY_KEY.dip;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      if (isPlaying && !isCalm) clock += dt;
      motion = 0;
      movePedals(dt);
      moveCables();
      moveKeys(dt);
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setOrder, setSource, setSound, setPlaying,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(kind, name) {
        const figure = machine.figures.find((entry) => entry.name === name);
        const part = { play: machine.playKey.cap, source: machine.sourceKeys.find((key) => key.name === name)?.cap, pedal: figure?.targets[0], knob: figure?.targets.at(-2) }[kind];
        return stage.screenPosition(part, kind === 'pedal' ? new THREE.Vector3(0, 0, 1.4) : undefined);
      },
    };
  }

  Studio.createPedalboard = createPedalboard;
})();
