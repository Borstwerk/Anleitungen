/* Das Pult als 3D-Gerät. Es zeigt nur den Stand, den die Seite vorgibt, und meldet jede Berührung über `handlers`. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { deskParts: parts, createStage, approach, kit } = Studio;

  const DECKS = ['a', 'b'];
  const KNOBS = ['high', 'mid', 'low', 'filter'];
  const KEY_LIFT = 0.36;
  const DIAL_PER_PIXEL = 0.011;
  const CENTER_Z = 2.9; // rückt Pult und Tanzfläche gemeinsam in die Mitte der Drehung
  const INTRO = 1.4;
  const DROP = { height: 7, time: 0.55, gap: 0.05 }; // Teile fallen nacheinander auf das Pult

  /**
   * @param {{ tracks, screen, padLabels: { name: string, label: string }[], handlers }} options
   *   handlers: onTap(deck), onHold(deck), onScratch(deck, beats), onLetGo(deck), onKey(deck, name), onControl(deck, control, change)
   */
  function createDesk({ canvas, slot, isCalm, onChange, tracks, screen, padLabels, handlers }) {
    const root = new THREE.Group();
    const pieces = new Map(); // Name wie 'a.fader' → { group, meshes, ground, wait, isShown }
    const targets = []; // bedienbare Teile, die gerade auf dem Pult sind
    const body = parts.createCase();
    const display = parts.createScreen(screen);
    const floor = Studio.createDanceFloor();
    const cross = parts.createFader({ x: 0, z: parts.CROSS.z, length: parts.CROSS.length, color: kit.COLORS.ink, isAcross: true });
    const decks = Object.fromEntries(DECKS.map((name) => [name, buildDeck(name)]));
    const placeholders = parts.createPlaceholders(padLabels.map(({ name }) => name));
    root.add(body, placeholders.print, parts.createCasePrint(), parts.createUnderside(), parts.createBrand(), display.group, floor.root, cross.group);
    root.position.z = CENTER_Z;
    addPiece('cross', cross.group, cross.parts);
    const pointer = Studio.createPointer(root, isCalm);
    let pointed = null; // Name des Teils unter dem Zeiger
    let signs = null; // Wegweiser, falls die Seite welche aufstellt
    makeUsable(cross.parts, { action: 'control', gesture: 'dial', control: 'cross' });

    let floorState = { mood: 'wait', beat: 0, isCheering: false, energy: 0 };
    let hand = null; // Stelle der Hand auf der Platte
    let time = isCalm ? INTRO : 0;

    function makeUsable(meshes, userData) {
      meshes.forEach((mesh) => { mesh.userData = userData; });
    }

    function addPiece(name, group, meshes) {
      pieces.set(name, { group, meshes, ground: group.position.y, wait: 0, isShown: true });
      targets.push(...meshes);
    }

    function buildDeck(name) {
      const side = parts.sideOf(name);
      const { color } = tracks[name];
      const platter = parts.createPlatter(name, tracks[name]);
      const fader = parts.createFader({ x: side * parts.CHANNEL, z: parts.FADER.z, length: parts.FADER.length, color });
      const tempo = parts.createFader({ x: side * parts.OUTER, z: parts.TEMPO.z, length: parts.TEMPO.length, color: kit.COLORS.ink });
      const dials = Object.fromEntries(KNOBS.map((knob) => [knob, parts.createDial({
        x: side * parts.CHANNEL, z: parts.KNOB_ROWS[knob], radius: 0.3, color: knob === 'filter' ? color : null,
      })]));
      const keys = new Map(padLabels.map(({ name: key, label }, index) => [key, parts.createPad({ ...parts.padPosition(name, index), label, color })]));
      [['play', 'Start', '#f3bd2e'], ['sync', 'Sync', '#a9d6bf']].forEach(([key, label, keyColor], row) => {
        keys.set(key, parts.createPad({ x: side * parts.OUTER, z: parts.PAD.rows[row], label, color: keyColor }));
      });

      makeUsable([platter.vinyl], { action: 'platter', gesture: 'slide', deck: name });
      makeUsable(fader.parts, { action: 'control', gesture: 'dial', deck: name, control: 'fader' });
      makeUsable(tempo.parts, { action: 'control', gesture: 'dial', deck: name, control: 'pitch' });
      KNOBS.forEach((knob) => makeUsable(dials[knob].parts, { action: 'control', gesture: 'dial', deck: name, control: knob }));
      keys.forEach((key, keyName) => makeUsable([key.cap], { action: 'key', gesture: 'press', deck: name, key: keyName }));
      root.add(platter.group, fader.group, tempo.group, ...Object.values(dials).map(({ group }) => group), ...[...keys.values()].map((key) => key.root));
      addPiece(`${name}.platter`, platter.group, [platter.vinyl]);
      addPiece(`${name}.fader`, fader.group, fader.parts);
      addPiece(`${name}.pitch`, tempo.group, tempo.parts);
      KNOBS.forEach((knob) => addPiece(`${name}.${knob}`, dials[knob].group, dials[knob].parts));
      keys.forEach((key, keyName) => addPiece(`${name}.${keyName}`, key.root, [key.cap]));
      return { platter, fader, tempo, dials, keys };
    }

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange,
        onHover() {},
        onPress(target) {
          if (target.action === 'platter') handlers.onTap(target.deck);
          if (target.action === 'sign') target.onPress();
          if (target.action !== 'key') return;
          decks[target.deck].keys.get(target.key).press = 1;
          handlers.onKey(target.deck, target.key);
        },
        onDial(target, pixels, movement) {
          if (target.action === 'platter') scratch(target, movement);
          else handlers.onControl(target.deck, target.control, changeOf(target.control, pixels, movement));
        },
        onRelease(target) {
          if (target.action !== 'platter') return;
          hand = null;
          handlers.onLetGo(target.deck);
        },
      },
    });

    /** Schieber folgen dem Zeiger aus jedem Blickwinkel, Knöpfe drehen mit rauf und rechts. */
    function changeOf(control, pixels, movement) {
      const plane = stage.toPlane(root, movement);
      if (control === 'cross') return (plane.x / parts.CROSS.length) * 2;
      if (control === 'fader') return -plane.z / parts.FADER.length;
      if (control === 'pitch') return (-plane.z / parts.TEMPO.length) * 2;
      return pixels * DIAL_PER_PIXEL;
    }

    function scratch(target, movement) {
      const { group } = decks[target.deck].platter;
      if (!hand) {
        const point = root.worldToLocal(target.point.clone());
        hand = { x: point.x - group.position.x, z: point.z - group.position.z };
        handlers.onHold(target.deck);
      }
      const before = Math.atan2(hand.z, hand.x);
      const plane = stage.toPlane(root, movement);
      hand = { x: hand.x + plane.x, z: hand.z + plane.z };
      const turn = Math.atan2(hand.z, hand.x) - before;
      const shortest = Math.atan2(Math.sin(turn), Math.cos(turn));
      handlers.onScratch(target.deck, (shortest / (Math.PI * 2)) * parts.BEATS_PER_TURN);
    }

    stage.show({
      root,
      bounds: { width: 17.4, depth: 13.8, height: 1.5, top: 3.9 },
      elevation: 41, azimuth: 0,
      targets,
      blockers: [...body.children, display.frame],
    });

    /* ---------- Zustand von außen ---------- */

    /** @param {object} scene Reglerstände; das Tempo als Anteil von -1 bis 1 */
    function showControls(scene) {
      cross.show((scene.cross + 1) / 2);
      DECKS.forEach((name) => {
        const { fader, tempo, dials } = decks[name];
        fader.show(scene[name].fader);
        tempo.show((scene[name].pitch + 1) / 2);
        KNOBS.forEach((knob) => dials[knob].show(scene[name][knob]));
      });
    }

    /** @param {Record<'a' | 'b', Set<string>>} lit eingeschaltete Tasten je Deck */
    function showKeys(lit) {
      DECKS.forEach((name) => decks[name].keys.forEach((key, keyName) => { key.isOn = lit[name].has(keyName); }));
    }

    /** @param {Record<'a' | 'b', number>} beats Stelle jedes Decks */
    function turnPlatters(beats) {
      DECKS.forEach((name) => { decks[name].platter.group.rotation.y = (-beats[name] / parts.BEATS_PER_TURN) * Math.PI * 2; });
    }

    /**
     * Zeigt nur die genannten Teile. Neue fallen von oben herab, fehlende sind gestrichelt.
     * @param {string[] | null} names `null` zeigt alles
     * @param {(name: string) => string} labelOf Aufschrift im Umriss eines fehlenden Teils
     */
    function showParts(names, labelOf = () => '') {
      let queue = 0;
      pieces.forEach((piece, name) => {
        const isShown = !names || names.includes(name);
        if (isShown && !piece.isShown && !isCalm) piece.wait = DROP.time + DROP.gap * queue++;
        if (!isShown) piece.wait = 0;
        Object.assign(piece, { isShown });
        piece.group.visible = isShown;
      });
      renewTargets();
      placeholders.show([...pieces].filter(([, { isShown }]) => !isShown).map(([name]) => ({ name, label: labelOf(name) })));
    }

    /** Bedienbar ist nur, was zu sehen ist. */
    function renewTargets() {
      targets.length = 0;
      pieces.forEach(({ isShown, meshes }) => { if (isShown) targets.push(...meshes); });
      if (signs?.root.visible) targets.push(...signs.meshes);
    }

    /** @param {{ root: THREE.Group, meshes: THREE.Mesh[], update: (dt: number) => boolean }} group Schilder, siehe Pult/scripts/signs.js */
    function addSigns(group) {
      signs = group;
      root.add(group.root);
    }

    function showSigns(isShown) {
      if (!signs || signs.root.visible === isShown) return;
      signs.root.visible = isShown;
      renewTargets();
    }

    /** Stellt den Zeiger über ein Teil, zum Beispiel 'a.play'. `null` nimmt ihn weg. */
    function pointAt(name) {
      pointed = name;
    }

    /* ---------- Bewegung ---------- */

    function dropPieces(dt) {
      let isMoving = false;
      pieces.forEach((piece) => {
        if (!piece.wait && piece.group.position.y === piece.ground) return;
        piece.wait = Math.max(0, piece.wait - dt);
        piece.group.position.y = piece.ground + DROP.height * Math.min(1, piece.wait / DROP.time) ** 2;
        isMoving = true;
      });
      return isMoving;
    }

    function movePointer(dt) {
      const piece = pieces.get(pointed);
      // Der bewegliche Teil bestimmt den Ort, damit der Zeiger dem Schieber folgt.
      return pointer.update(piece?.isShown ? piece.meshes[0] : null, dt);
    }

    function settleKeys(dt) {
      let isMoving = false;
      DECKS.forEach((name) => decks[name].keys.forEach((key) => {
        key.press = approach(key.press, 0, 13, dt);
        const glow = approach(key.material.emissiveIntensity, key.isOn ? 0.75 : 0, 14, dt);
        isMoving ||= key.press > 0.004 || Math.abs(glow - key.material.emissiveIntensity) > 0.002;
        key.material.emissiveIntensity = glow;
        key.glow.material.opacity = glow * 0.9;
        key.cap.position.y = KEY_LIFT - Math.max(key.press * 0.24, key.isOn ? 0.12 : 0);
      }));
      return isMoving;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      time += dt;
      const areKeysMoving = settleKeys(dt);
      const isDancing = floor.update(floorState, dt);
      const isDropping = dropPieces(dt);
      const isPointing = movePointer(dt);
      const areSignsMoving = Boolean(signs?.update(dt));
      display.texture.needsUpdate = true;
      stage.render(dt, Math.max(0, 1 - time / INTRO) ** 3);
      return time < INTRO + 0.2 || areKeysMoving || isDancing || isDropping || isPointing || areSignsMoving || stage.isMoving();
    }

    return {
      frame: stage.measure, render, showControls, showKeys, showParts, pointAt, turnPlatters, addSigns, showSigns,
      /** Mitte eines Teils auf dem Pult. */
      placeOf: (name) => pieces.get(name).group.position,
      showFloor(state) { floorState = state; },
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Teils wie 'a.play', für automatische Tests. */
      positionOf(name) {
        const isPlatter = name.endsWith('platter');
        return stage.screenPosition(pieces.get(name).meshes[0], isPlatter ? new THREE.Vector3(1.4, 0.12, 0) : undefined);
      },
    };
  }

  Studio.createDesk = createDesk;
})();
