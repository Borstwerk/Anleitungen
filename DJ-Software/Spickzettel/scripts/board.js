/* Die Fallblatttafel in 3D. Sie klappt auf den gewählten Eintrag um, und zwei Reisende warten davor. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { boardParts, approach, terms, djPrograms } = Studio;
  const { BOARD, PLATFORM, HEAD, ROWS } = boardParts;

  const INTRO = 1.2;
  const PHONE = 600; // Pixel, darunter gilt die schmale Bühne
  const INK = { head: '#ffd257', own: '#ffd257', other: '#f6ead0', open: '#a58d99' };
  const OPEN = 'noch nicht geprüft';
  const FLIPS = { first: 3, perRow: 0.9 }; // Jede Zeile blättert etwas länger als die darüber.
  const STAGGER = 0.05;
  const CHEER = 1.4; // Sekunden
  const BEATS_PER_SECOND = 2;

  /** @param {{ onKey(name), onProgram(name), onClack(strength) }} handlers */
  function createBoardDevice({ canvas, slot, isCalm, onChange, handlers }) {
    const root = new THREE.Group();
    const isNarrow = slot.clientWidth < PHONE;
    const width = isNarrow ? PLATFORM.narrow : PLATFORM.width;
    const print = Studio.createFlapPrinter();
    const board = boardParts.createBoard(djPrograms);
    const keys = Studio.createKeyRow(boardParts.KEYS, { size: 1.15, y: 0, z: 1.05 });
    const crowd = Studio.createDanceFloor({ places: boardParts.GUESTS, arrival: [0, 1], hasSteps: false });
    crowd.figures.forEach((figure) => { figure.rotation.y = -Math.sign(figure.position.x) * 0.55; });

    let own = 0;
    let term = null;
    let time = isCalm ? INTRO : 0;
    let beat = 0;
    let joy = 0;
    let wasFlipping = false;

    const headRow = Studio.createFlapRow({ width: HEAD.width, height: HEAD.height, print: (text) => print(text, INK.head, HEAD.width, HEAD.height), onClack: () => handlers.onClack(1) });
    headRow.root.position.set(0, HEAD.y, 0.03);
    const inkOf = (index, text) => (text === OPEN ? INK.open : INK[index === own ? 'own' : 'other']);
    const rows = djPrograms.map((_, index) => {
      const row = Studio.createFlapRow({
        width: ROWS.width, height: ROWS.height, onClack: () => handlers.onClack(0.55),
        print: (text) => print(text, inkOf(index, text), ROWS.width, ROWS.height),
      });
      row.root.position.set(ROWS.x, boardParts.rowY(index), 0.03);
      return row;
    });
    const flaps = [headRow, ...rows];
    board.root.add(...flaps.map((row) => row.root));
    flaps.forEach((row) => row.set(''));
    root.add(boardParts.createPlatform(width), board.root, ...keys.roots);
    if (!isNarrow) root.add(boardParts.createSuitcase(), crowd.root);

    const stage = Studio.createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange, onHover() {}, onDial() {},
        onPress({ action, name }) {
          if (action === 'program') { handlers.onProgram(name); return; }
          keys.push(name);
          handlers.onKey(name);
        },
      },
    });
    stage.show({
      root,
      bounds: { width, depth: PLATFORM.depth, height: PLATFORM.height, top: BOARD.bottom + BOARD.height },
      elevation: 15, azimuth: 0,
      targets: [...keys.caps, ...board.hits], blockers: [],
    });

    const textOf = (entry, row) => (row === 0 ? entry.title : entry.names[row - 1] ?? OPEN);

    /** Andere Einträge, die beim Blättern vorbeikommen. */
    function fillers(row) {
      const count = Math.round(FLIPS.first + row * FLIPS.perRow);
      const start = terms.indexOf(term) + 1;
      return Array.from({ length: count }, (_, index) => textOf(terms[(start + index * 5) % terms.length], row));
    }

    /** @param {{ term: object, own: number }} next `own` ist die Zeile des eigenen Programms */
    function show(next) {
      const isNew = next.term !== term;
      const hasMoved = next.own !== own;
      if (!isNew && !hasMoved && term) return;
      term = next.term;
      own = next.own;
      flaps.forEach((row, index) => {
        const text = textOf(term, index);
        if (isNew && !isCalm) row.flipTo([...fillers(index), text], index * STAGGER);
        else if (isCalm || !row.isMoving) row.set(text);
      });
    }

    function render(dt) {
      if (!term) return false;
      time += dt;
      flaps.forEach((row) => row.update(dt));
      const isFlipping = flaps.some((row) => row.isMoving);
      if (wasFlipping && !isFlipping) joy = CHEER;
      wasFlipping = isFlipping;
      joy = Math.max(0, joy - dt);
      beat += dt * BEATS_PER_SECOND;
      const isCrowdMoving = crowd.update({ mood: joy > 0 ? 'dance' : 'wait', beat, isCheering: true, energy: 0.5 }, dt);
      let isGlowing = false;
      board.lamps.forEach((lamp, index) => {
        const goal = index === own ? 1.8 : 0;
        lamp.emissiveIntensity = approach(lamp.emissiveIntensity, goal, 12, dt);
        if (Math.abs(lamp.emissiveIntensity - goal) > 0.01) isGlowing = true;
      });
      const areKeysMoving = keys.update(dt);
      stage.render(dt, Math.max(0, 1 - time / INTRO) ** 3);
      return isFlipping || isCrowdMoving || isGlowing || areKeysMoving || time < INTRO + 0.2 || stage.isMoving();
    }

    return {
      frame: stage.measure, render, show,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition einer Taste oder Zeile, für automatische Tests. */
      positionOf: (name) => stage.screenPosition(keys.capOf(name) ?? board.hits.find(({ userData }) => userData.name === name)),
    };
  }

  Studio.createBoardDevice = createBoardDevice;
})();
