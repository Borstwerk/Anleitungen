/* Das Spielbrett in 3D: Die Figur geht durch den Song, springt zu Fahnen und kreist im Zaun. Dahinter schauen Gäste zu. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { boardParts: parts, CUE_FLAGS, tracks } = Studio;

  const INTRO = 1.4;
  const FENCES = 3; // so viele Zeilen kann ein Loop höchstens berühren
  const FLAG_TILT = -0.26;
  const STEP = 0.5; // Höhe je Einheit Sprunghöhe
  const LANES = { a: 0.06, b: 0.34, ghost: 0.06 }; // B geht etwas weiter vorn, sonst verdeckt eine Figur die andere
  /** x, z, Höhe über dem Boden, Größe, Farbe, Kopfbedeckung */
  const AUDIENCE = [
    [-2.6, -4.7, 0.2, 1.3, '#a9d6bf', 'cap'], [-0.2, -5, 0.3, 1.42, '#8fbcd6'], [2.2, -4.7, 0.2, 1.3, '#ee6a34', 'bobble'],
    [4.7, -5, 0.3, 1.4, '#f0e2c4'], [7.1, -4.7, 0.2, 1.32, '#b7a0d8', 'cap'],
  ];
  /** Platz und Höhe setzt `movePawns`, hier zählen nur Größe, Farbe und Mütze. */
  const PAWNS = { a: [0, 0, 0, 0.55, '#fff0b8', 'cap'], b: [0, 0, 0, 0.55, tracks.b.color, 'bobble'], ghost: [0, 0, 0, 0.55, '#ffffff'] };
  const GLOW = 0.45; // Figuren leuchten etwas, weil die Sonne von hinten kommt

  const inOrder = (places) => places.map((_, index) => index);

  /** @param {(name: string) => void} onKey */
  function createGameBoard({ canvas, slot, isCalm, onChange, onKey }) {
    const root = new THREE.Group();
    const board = parts.createBoard();
    const audience = Studio.createDanceFloor({ places: AUDIENCE, arrival: inOrder(AUDIENCE), hasSteps: false });
    const names = Object.keys(PAWNS);
    const pawns = Studio.createDanceFloor({ places: Object.values(PAWNS), arrival: inOrder(names), hasSteps: false });
    const flags = Array.from({ length: CUE_FLAGS }, (_, index) => parts.createFlag(index + 1));
    const start = parts.createStart();
    const fences = Array.from({ length: FENCES }, parts.createFence);
    const keys = parts.createKeys();
    const display = parts.createSizeDisplay();
    pawns.figures.forEach(lightUp);
    fadeGhost(pawns.figures[names.indexOf('ghost')]);
    root.add(
      ...board.bodies, ...board.extras, audience.root, pawns.root, ...flags, start,
      ...fences.map((fence) => fence.root), ...keys.roots, display.print,
    );
    const pointer = Studio.createPointer(root, isCalm, 0.75);

    let view = null; // siehe show()
    let time = isCalm ? INTRO : 0;

    const stage = Studio.createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange,
        onHover() {},
        onPress({ action, name }) {
          if (action !== 'key') return;
          keys.push(name);
          onKey(name);
        },
        onDial() {},
      },
    });
    stage.show({
      root,
      bounds: { width: 17.8, depth: 8.6, height: 1.7, top: 1.2 },
      elevation: 40, azimuth: 0,
      targets: keys.caps, blockers: board.bodies,
    });

    function lightUp(figure) {
      figure.traverse(({ material }) => {
        if (!material) return;
        material.emissive.copy(material.color);
        material.emissiveIntensity = GLOW;
      });
    }

    function fadeGhost(figure) {
      figure.traverse((node) => {
        if (!node.material) return;
        Object.assign(node.material, { transparent: true, opacity: 0.5, depthWrite: false });
        node.castShadow = false;
      });
    }

    /**
     * @param {object} next Stand aus `createWalkView`, dazu:
     * @param {string} next.mood Stimmung aus `checkMix`
     * @param {boolean} next.isCheering
     * @param {Set<string>} next.lit leuchtende Tasten
     * @param {string | null} next.target Taste, auf die der Pfeil zeigt
     */
    function show(next) {
      view = next;
      keys.light(view.lit);
      display.show(view.loopSize);
      fences.forEach((fence, index) => fence.show(view.fence[index]));
      flags.forEach((flag, index) => {
        const planted = view.flags.find(({ number }) => number === index + 1);
        flag.visible = Boolean(planted);
        if (!planted) return;
        const { x, z } = parts.positionOf(planted);
        flag.position.set(x, parts.TOP, z - parts.ROW.depth * 0.36);
        flag.rotation.z = planted.isCrooked ? FLAG_TILT : 0;
      });
      start.visible = Boolean(view.start);
      if (view.start) {
        const { x, z } = parts.positionOf(view.start);
        start.position.set(x, parts.TOP + 0.05, z + parts.ROW.depth * 0.36);
      }
    }

    function movePawns() {
      names.forEach((name, index) => {
        const figure = pawns.figures[index];
        const pawn = view.pawns[name];
        figure.visible = Boolean(pawn);
        if (!pawn) return;
        const { x, z } = parts.positionOf(pawn);
        figure.position.set(x, parts.TOP + pawn.lift * STEP, z + LANES[name]);
      });
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      if (!view) return false;
      time += dt;
      const { mood, beat, isCheering } = view;
      const isDancing = audience.update({ mood, beat, isCheering, energy: 0.6 }, dt);
      const isStepping = pawns.update({ mood, beat, isCheering, energy: 0.1 }, dt);
      movePawns();
      const arePressed = keys.update(dt);
      const isPointing = pointer.update(keys.capOf(view.target), dt);
      stage.render(dt, Math.max(0, 1 - time / INTRO) ** 3);
      return isDancing || isStepping || arePressed || isPointing || time < INTRO + 0.2 || stage.isMoving();
    }

    return {
      frame: stage.measure, render, show,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition einer Taste, für automatische Tests. */
      positionOf: (name) => stage.screenPosition(keys.capOf(name)),
    };
  }

  Studio.createGameBoard = createGameBoard;
})();
