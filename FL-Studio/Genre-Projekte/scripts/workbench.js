/*
 * Die Werkbank: Links hängen die Teile im Gießrahmen, rechts wächst das Modell. Jedes Teil ist ein Bauschritt.
 * Eingebaute Teile bewegen sich mit ihrer Spur.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, kits, kitRules, workbenchParts: parts, createStage, approach } = Studio;

  const PLAY_KEY = { size: 1.5, lift: 0.44, dip: 0.26 };
  const KEY = { up: 0.46, down: 0.24 };
  const SPEED = { flight: 3.6, key: 14, pulse: 5 };
  const FLIGHT_HEIGHT = 2;
  const FLIGHT_DELAY = 0.09; // Sekunden zwischen zwei Teilen, die gleichzeitig starten
  const HOP = 0.14;
  const SQUASH = 0.075; // Sidechain: So weit geht das Haus bei jeder Kick in die Knie.
  const CROOKED = -0.055; // Humanize: Der Rekorder steht leicht schief.
  const INTRO_DURATION = 1.5;
  const REST = 0.002;
  const TAG_COLORS = { idle: new THREE.Color(kit.COLORS.ink), current: new THREE.Color('#ee6a34') };
  const FACING = { front: new THREE.Quaternion(), top: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2) };
  const SIDEWAYS = new THREE.Vector3(0, 0, 1);

  /**
   * @param {object} options
   * @param {object} options.handlers onChange, onPlay, onKit(name), onStep(index), onStepBy(delta)
   * @param {boolean} options.isCalm lässt Auftritt und Flüge weg, für reduzierte Bewegung
   */
  function createWorkbench({ canvas, slot, handlers, isCalm }) {
    let machine = null;
    let kitName = null;
    let step = 0;
    let isPlaying = false;
    let beat = 0;
    let squash = 0;
    let crooked = 0;
    let introTime = isCalm ? Infinity : 0;

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial: () => {},
        onPress({ action, name, index, by }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'kit') handlers.onKit(name);
          if (action === 'piece') handlers.onStep(index);
          if (action === 'step') {
            machine.stepKeys[by < 0 ? 0 : 1].press = 1;
            handlers.onStepBy(by);
          }
        },
      },
    });

    /* ---------- Aufbau ---------- */

    function build(layout) {
      const root = new THREE.Group();
      // Die Bühne dreht um den Nullpunkt, deshalb liegt alles in einer verschobenen Gruppe.
      const deck = new THREE.Group();
      deck.position.z = -(layout.front + layout.back) / 2;
      root.add(deck);
      const body = parts.createCase(layout);
      const kitKeys = parts.createKitKeys(layout);
      const stepKeys = parts.createStepKeys(layout);
      const playKey = kit.createPlayKey(PLAY_KEY.size);
      playKey.root.position.set(layout.play.x, 0, layout.play.z);
      playKey.cap.userData = { action: 'play', gesture: 'press' };
      playKey.press = 0;
      deck.add(
        body, parts.createCasePrint(layout), parts.createMat(layout), parts.createBackPrint(layout), parts.createUnderside(layout),
        ...[...kitKeys, ...stepKeys, playKey].map((key) => key.root),
      );
      const fixedTargets = [...kitKeys, ...stepKeys, playKey].map((key) => key.cap);
      return {
        layout, root, deck, body, kitKeys, stepKeys, playKey, fixedTargets, kitName: null, frame: null, pieces: [],
        // Die Bühne liest diese Liste bei jedem Klick. Neue Teile tragen sich hier ein.
        targets: [...fixedTargets],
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
      if (kitName) mountKit();
      stage.show({
        root: machine.root,
        bounds: { width: layout.width + 0.3, depth: layout.front - layout.back, height: 1.5, top: isPortrait ? 3.4 : 4.3 },
        elevation: isPortrait ? 44 : 25,
        azimuth: isPortrait ? 0 : -17,
        targets: machine.targets,
        blockers: machine.body.children,
      });
    }

    /** Hängt die Teile des gewählten Bausatzes in einen frischen Rahmen. */
    function mountKit() {
      const { deck, layout } = machine;
      [machine.frame?.group, ...machine.pieces.map(({ group }) => group)].filter(Boolean).forEach(discard);
      const pieces = parts.createPieces(kitName);
      const rack = parts.createFrame(layout, pieces.length);
      pieces.forEach((piece, index) => {
        parts.createGates(rack.slots[index], piece.slotHeight);
        piece.wait = 0;
        piece.slot = slotPose(rack, index, piece);
        piece.home = new THREE.Vector3(layout.mat.x, 0.05, layout.mat.z).add(piece.center);
      });
      deck.add(rack.group, ...pieces.map(({ group }) => group));
      Object.assign(machine, { frame: rack, pieces, kitName });
      machine.targets.splice(0, Infinity, ...machine.fixedTargets, ...pieces.flatMap(({ touchable }) => touchable));
    }

    function slotPose(rack, index, { facing, slotScale }) {
      rack.group.updateMatrixWorld(true); // Der Rahmen hängt noch nirgends, seine Welt ist die Werkbank.
      const position = new THREE.Vector3();
      const quaternion = new THREE.Quaternion();
      const scale = new THREE.Vector3();
      rack.slots[index].matrixWorld.decompose(position, quaternion, scale);
      return { position, quaternion: quaternion.multiply(FACING[facing]), scale: scale.x * slotScale };
    }

    function discard(object) {
      object.removeFromParent();
      object.traverse((node) => {
        node.geometry?.dispose();
        node.material?.map?.dispose();
        node.material?.dispose();
      });
    }

    /* ---------- Zustand von außen ---------- */

    function setStep(nextKit, nextStep) {
      const isNewKit = nextKit !== kitName;
      kitName = nextKit;
      if (isNewKit) mountKit();
      const isBuilding = nextStep >= step || isNewKit;
      step = nextStep;
      // Fehlen mehrere Teile, fliegen sie nacheinander los: vorwärts von unten nach oben, rückwärts umgekehrt.
      const moving = machine.pieces.filter(({ index, share }) => (index <= step) !== (share > 0.5));
      if (!isBuilding) moving.reverse();
      moving.forEach((piece, order) => { piece.wait = isCalm ? 0 : order * FLIGHT_DELAY; });
    }

    /** @param {string[]} layers Spuren, die gerade angeschlagen haben */
    function hit(layers) {
      const { steps, layers: plan } = kits[kitName];
      machine.pieces.forEach((piece) => {
        const { adds = [] } = steps[piece.index];
        if (adds.some((name) => layers.includes(name))) piece.pulse = 1;
      });
      const isPumping = kitRules.layersUntil(kits[kitName], step).some((name) => plan[name].effect === 'sidechain');
      if (isPumping && layers.includes('kick')) squash = 1;
    }

    /** @param {number} value Schläge seit dem Start, mit Nachkommastellen */
    function setBeat(value) {
      beat = value;
    }

    function setPlaying(value) {
      if (value !== isPlaying) machine.playKey.press = 1;
      isPlaying = value;
      machine.playKey.showPlaying(value);
    }

    /* ---------- Bewegung ---------- */

    /** Nähert an und meldet in `motion`, wie weit es noch ist. */
    let motion = 0;
    function ease(value, target, speed, dt) {
      const next = isCalm ? target : approach(value, target, speed, dt);
      motion = Math.max(motion, Math.abs(target - next));
      return next;
    }

    const position = new THREE.Vector3();
    const lean = new THREE.Quaternion();

    function movePieces(dt) {
      const { pieces, layout, frame: { tags } } = machine;
      const isCrooked = kitRules.layersUntil(kits[kitName], step).some((name) => kits[kitName].layers[name].effect === 'humanize');
      crooked = ease(crooked, isCrooked ? CROOKED : 0, SPEED.flight, dt);
      squash = ease(squash, 0, SPEED.pulse, dt);
      lean.setFromAxisAngle(SIDEWAYS, crooked);
      const height = 1 - squash * SQUASH;
      pieces.forEach((piece) => {
        const { group, slot: hanging, home, animate } = piece;
        const isBuiltIn = piece.index <= step;
        if (piece.wait > 0) {
          piece.wait -= dt;
          motion = 1;
        } else piece.share = ease(piece.share, isBuiltIn ? 1 : 0, SPEED.flight, dt);
        piece.pulse = ease(piece.pulse, 0, SPEED.pulse, dt);
        const share = piece.share > 0.999 ? 1 : piece.share;
        const isResting = share === 1;

        position.copy(home);
        position.y = 0.05 + (home.y - 0.05) * height;
        position.x -= layout.mat.x;
        position.applyQuaternion(lean);
        position.x += layout.mat.x;
        if (isResting && !animate) position.y += piece.pulse * HOP;
        group.position.lerpVectors(hanging.position, position, share);
        group.position.y += Math.sin(share * Math.PI) * FLIGHT_HEIGHT;
        group.quaternion.slerpQuaternions(hanging.quaternion, lean, share);
        const scale = hanging.scale + (1 - hanging.scale) * share;
        group.scale.set(scale, scale * (isResting ? height : 1), scale);
        animate?.({ pulse: isResting ? piece.pulse : 0, beat: isResting ? beat : 0, isPlaying: isPlaying && isResting });
        tags[piece.index].surface.color.copy(piece.index === step ? TAG_COLORS.current : TAG_COLORS.idle);
      });
    }

    function moveKeys(dt) {
      const { kitKeys, stepKeys, playKey } = machine;
      kitKeys.forEach((key) => {
        key.level = ease(key.level, key.name === kitName ? 1 : 0, SPEED.key, dt);
        key.cap.position.y = KEY.up + (KEY.down - KEY.up) * key.level;
        key.material.emissiveIntensity = 0.18 * key.level;
        key.glow.material.opacity = 0.3 * key.level;
      });
      stepKeys.forEach((key) => {
        key.press = ease(key.press, 0, 13, dt);
        key.cap.position.y = KEY.up - key.press * (KEY.up - KEY.down);
      });
      playKey.press = ease(playKey.press, 0, 13, dt);
      playKey.cap.position.y = PLAY_KEY.lift - playKey.press * PLAY_KEY.dip;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      motion = 0;
      movePieces(dt);
      moveKeys(dt);
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setStep, hit, setBeat, setPlaying,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(kind, index = 0) {
        const { kitKeys, stepKeys, playKey, pieces } = machine;
        return stage.screenPosition({ play: playKey.cap, kit: kitKeys[index]?.cap, step: stepKeys[index]?.cap, piece: pieces[index]?.group }[kind]);
      },
    };
  }

  Studio.createWorkbench = createWorkbench;
})();
