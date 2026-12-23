/*
 * Die Lernmaschine als Explosionszeichnung. Kennt weder Texte noch Song, Eingaben meldet sie über `handlers`.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { layers, layerIndex, explodedParts, machineParts, kit, createStage, approach, moveMachineKey, isMachineKeyMoving } = Studio;
  const { REST, createLid, placeKey, createBoard, createBattery, createTray, createPaper } = explodedParts;

  const BASE = -0.22; // hebt die Maschine so an, dass der Zettel auf dem Boden liegt
  const GAP = 2.45; // Abstand zweier Schichten, wenn alles zerlegt ist
  const PULL = 1.6; // so weit kommt die gewählte Schicht nach vorn
  const OPENING = 1.9; // so weit weichen die Schichten darüber zusätzlich aus
  const BATTERY_OUT = { x: 5.6, z: 1.2, turn: -0.35 };
  const SPEED = { spread: 3.2, pull: 7, battery: 5 };
  const START_DELAY = 0.7; // erst zeigen, was gleich zerlegt wird
  const SETTLED = 0.002;
  const PROBES = { ideas: [-6.4, 0.44, 2.9], human: [0, 0, 1.4], checks: [-5, 0, 3.4], other: [-6, 0, 4] };

  /** @param {{ handlers: { onChange, onLayer(id: string), onPlay() } }} options */
  function createExplodedMachine({ canvas, slot, handlers, isCalm }) {
    const display = Studio.createMachineDisplay();
    let model = null;
    let hovered = null;
    let selected = null;
    let scene = { isApart: true, hasBattery: true };
    let spread = isCalm ? 1 : 0;
    let batteryOut = 0;
    let time = 0;

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange, onDial: () => {},
        onHover: (target) => { hovered = target; },
        onPress: ({ action, id }) => (action === 'play' ? handlers.onPlay() : handlers.onLayer(id)),
      },
    });

    /* ---------- Aufbau ---------- */

    function build() {
      const layout = Studio.createMachineLayout(false);
      const root = new THREE.Group();
      root.position.y = BASE;
      const lid = createLid(layout, Studio.keys, display.canvas);
      const caps = { group: new THREE.Group(), solids: [] };
      const stationKeys = Studio.keys.map((key, index) => (
        placeKey(machineParts.createStationKey(key, index, layout.keySize), layout.keys[index], lid.group, caps.group)));
      caps.solids = stationKeys.map(({ cap }) => cap);

      const playPart = kit.createPlayKey(layout.keySize);
      playPart.root.position.set(layout.play.x, 0, layout.play.z);
      lid.group.add(playPart.root);
      const playKey = Studio.createMachineKey(playPart);

      const parts = {
        ideas: caps, design: lid, code: createBoard(layout.width - 0.9, layout.depth - 0.9), human: createBattery(), rules: createTray(layout), checks: createPaper(),
      };
      const pieces = layers.map(({ id }, index) => {
        const { group, solids } = parts[id];
        solids.forEach((mesh) => { mesh.userData = { action: 'layer', gesture: 'tap', id }; });
        root.add(group);
        return { id, group, solids, height: (layers.length - 1 - index) * GAP, pull: 0 };
      });
      playKey.cap.userData = { action: 'play', gesture: 'press' };
      return { root, layout, pieces, stationKeys, playKey, screen: lid.texture, bounds: { width: layout.width, depth: layout.depth, height: 1.7, top: 0.4 } };
    }

    function frame() {
      if (!slot.getBoundingClientRect().width) return;
      if (model) {
        stage.measure();
        return;
      }
      model = build();
      stage.show({
        root: model.root, bounds: model.bounds, elevation: 24, azimuth: -16,
        targets: [...model.pieces.flatMap(({ solids }) => solids), model.playKey.cap], blockers: [],
      });
    }

    /* ---------- Bewegung ---------- */

    function ease(value, target, speed, dt) {
      const next = isCalm ? target : approach(value, target, speed, dt);
      return Math.abs(target - next) < SETTLED ? target : next;
    }

    const isWaiting = () => !isCalm && time < START_DELAY;
    const spreadTarget = () => (scene.isApart && !isWaiting() ? 1 : 0);
    const pullTarget = ({ id }) => (id === selected && scene.isApart ? 1 : 0);
    const batteryTarget = () => (scene.hasBattery ? 0 : 1);

    /** @param {number} opening so weit weicht das Teil nach oben aus */
    function movePiece(piece, opening, dt) {
      piece.pull = ease(piece.pull, pullTarget(piece), SPEED.pull, dt);
      const nudge = hovered?.id === piece.id ? 0.25 : 0;
      piece.group.position.set(0, REST[piece.id] + (piece.height + opening) * spread, (piece.pull * PULL + nudge) * spread);
      if (piece.id !== 'human') return;
      piece.group.position.x += BATTERY_OUT.x * batteryOut;
      piece.group.position.z += BATTERY_OUT.z * batteryOut;
      piece.group.rotation.y = BATTERY_OUT.turn * batteryOut;
    }

    /** Bewegt den Stapel von unten nach oben. Gibt zurück, wie weit das oberste Teil ausweicht. */
    function moveStack(dt) {
      let opening = 0;
      [...model.pieces].reverse().forEach((piece) => {
        movePiece(piece, opening, dt);
        opening += piece.pull * OPENING;
      });
      return opening - model.pieces[0].pull * OPENING;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      time += dt;
      spread = ease(spread, spreadTarget(), SPEED.spread, dt);
      batteryOut = ease(batteryOut, batteryTarget(), SPEED.battery, dt);
      const opening = moveStack(dt);
      model.bounds.top = 0.4 + ((layers.length - 1) * GAP + opening) * spread;
      model.stationKeys.forEach((key) => moveMachineKey(key, {}, dt));
      moveMachineKey(model.playKey, { isRaised: hovered?.action === 'play' }, dt);
      stage.render(dt);
      return isMoving();
    }

    function isMoving() {
      return isWaiting() || spread !== spreadTarget() || batteryOut !== batteryTarget() || stage.isMoving()
        || model.pieces.some((piece) => piece.pull !== pullTarget(piece)) || [...model.stationKeys, model.playKey].some(isMachineKeyMoving);
    }

    frame();

    return {
      frame, render,
      /** @param {{ isApart: boolean, hasBattery: boolean, selected: string }} next */
      setScene({ isApart, hasBattery, selected: id }) {
        scene = { isApart, hasBattery };
        selected = id;
        [...model.stationKeys, model.playKey].forEach((key) => { key.isOn = hasBattery; });
      },
      setPlaying: (value) => model.playKey.showPlaying(value),
      hit: (index, velocity) => Studio.hitMachineKey(model.stationKeys[index], velocity),
      /** Ohne Angabe bleibt der Bildschirm dunkel. */
      showOnDisplay(view) {
        if (view) display.draw(view); else display.clear();
        model.screen.needsUpdate = true;
      },
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      get spread() { return spread; },
      /** Bildschirmposition einer Schicht an einer Stelle, die keine andere verdeckt. Für automatische Tests. */
      layerScreenPosition: (id) => stage.screenPosition(model.pieces[layerIndex(id)].group, new THREE.Vector3(...(PROBES[id] ?? PROBES.other))),
    };
  }

  Studio.createExplodedMachine = createExplodedMachine;
})();
