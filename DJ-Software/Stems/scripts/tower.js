/* Der Steckturm in 3D: Teile hüpfen auf den Stab oder zurück auf ihren Platz, bewegen sich zur Musik und geraten ins Wackeln. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { towerParts, towerMap, stemParts, approach } = Studio;

  const INTRO = 1.4;
  const SETTLED = 0.003;
  const JUMP = { time: 0.55, height: 1.5 };
  const HOVER = 0.14; // so weit hebt sich ein Teil unter dem Zeiger
  const SWAY = { dance: 0.035, conflict: 0.075 }; // Neigung in Bogenmaß
  const THIN = { drums: 0.78, bass: 0.55 }; // so schmal wird, wem der Klangregler die Tiefen nimmt
  const POLE = { empty: 2.1, above: 0.5, inside: 0.9 };
  const ease = (value) => value * value * (3 - 2 * value);

  /** @param {{ onPart(id) }} handlers */
  function createTowerDevice({ canvas, slot, isCalm, onChange, handlers }) {
    const root = new THREE.Group();
    const tower = new THREE.Group(); // alles, was zusammen schwankt
    tower.position.y = towerParts.BASE;
    const pole = towerParts.createPole();
    const parts = stemParts.parts.map((part) => ({ ...towerParts.createPart(part), place: null, from: null, travel: 1, isOn: null, level: 0, width: 1, lift: 0 }));
    const crumbs = stemParts.parts.map(towerParts.createCrumbs).map((entry) => ({ ...entry, size: 0 }));
    root.add(...towerParts.createBoard(), pole.root, tower, ...crumbs.flatMap((entry) => entry.crumbs.map(({ mesh }) => mesh)));
    tower.add(...parts.map((part) => part.root));
    const pointer = Studio.createPointer(tower, isCalm, 0.85, -0.2);

    let view = null; // siehe show()
    let hovered = null;
    let time = isCalm ? INTRO : 0;
    let poleHeight = null;
    let sway = 0;

    const stage = Studio.createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange,
        onDial() {},
        onHover(target) { hovered = target?.id ?? null; },
        onPress: ({ id }) => handlers.onPart(id),
      },
    });
    stage.show({
      root,
      bounds: { width: 14.6, depth: 4.8, height: 1.7, top: towerParts.BASE + towerMap.TALLEST + 0.1 },
      elevation: 15, azimuth: 0,
      targets: parts.map(({ body }) => body),
      blockers: [],
    });

    /**
     * @param {object} next
     * @param {Set<string>} next.parts was auf dem Turm steckt
     * @param {Set<string>} next.residues wovon Krümel liegen bleiben
     * @param {boolean} next.isLowCut nimmt der Klangregler Song A die Tiefen?
     * @param {number} next.conflicts wie viele Teile sich in die Quere kommen
     * @param {string | null} next.waiting Art des Teils, das auf seinen Tausch wartet
     * @param {string | null} next.target Teil, auf das der Pfeil zeigt
     * @param {boolean} next.isSounding
     * @param {number} next.beat
     * @param {(id: string) => number} next.levelOf Lautstärke eines Teils, 0 bis 1
     */
    function show(next) { view = next; }

    /* ---------- Bewegung ---------- */

    let isMoving = false;
    function follow(value, target, speed, dt) {
      if (isCalm || Math.abs(target - value) < SETTLED) return target;
      isMoving = true;
      return approach(value, target, speed, dt);
    }

    /** Wo ein Teil hingehört, gemessen vom Fuß des Turms. */
    function goalOf(part, layout) {
      const spot = layout.spots.get(part.id);
      if (spot !== undefined) return { x: 0, y: spot, z: 0, scale: layout.scale };
      const home = towerMap.homeOf(part);
      return { ...home, y: home.y + towerParts.TOP - towerParts.BASE };
    }

    function movePart(part, layout, dt) {
      const goal = goalOf(part, layout);
      const isOn = view.parts.has(part.id);
      part.place ??= { ...goal };
      if (part.isOn !== null && part.isOn !== isOn) Object.assign(part, { from: { ...part.place }, travel: isCalm ? 1 : 0 });
      part.isOn = isOn;
      if (part.travel < 1) {
        part.travel = Math.min(1, part.travel + dt / JUMP.time);
        const share = ease(part.travel);
        ['x', 'y', 'z', 'scale'].forEach((axis) => { part.place[axis] = part.from[axis] + (goal[axis] - part.from[axis]) * share; });
        isMoving = true;
      } else ['x', 'y', 'z', 'scale'].forEach((axis) => { part.place[axis] = follow(part.place[axis], goal[axis], 13, dt); });

      const arc = 4 * part.travel * (1 - part.travel) * JUMP.height;
      const isWaiting = view.waiting === part.kind;
      const wiggle = isWaiting && !isCalm ? Math.abs(Math.sin(view.beat * Math.PI * 2)) * 0.12 : 0;
      part.lift = follow(part.lift, part.id === hovered && !isOn ? HOVER : 0, 14, dt);
      part.width = follow(part.width, view.isLowCut && part.side === 'a' && isOn ? THIN[part.kind] ?? 1 : 1, 9, dt);
      const { x, y, z, scale } = part.place;
      part.root.position.set(x, y + arc + part.lift + (isOn ? 0 : wiggle), z);
      part.root.rotation.z = isWaiting && isOn && !isCalm ? Math.sin(view.beat * Math.PI * 4) * 0.05 : 0;
      part.root.scale.set(scale * part.width, scale, scale * part.width);
    }

    function animatePart(part, dt) {
      const isAwake = view.isSounding && part.isOn;
      const level = isAwake ? view.levelOf(part.id) : 0;
      part.level = follow(part.level, level, level > part.level ? 60 : 16, dt);
      part.react(part.level, { beat: isCalm ? 0 : view.beat, isAwake });
    }

    function moveTower(layout, dt) {
      const wobble = view.conflicts * SWAY.conflict * Math.sin(view.beat * 2.7) + SWAY.dance * Math.sin(view.beat * Math.PI / 2);
      sway = follow(sway, view.isSounding && !isCalm ? wobble : 0, 10, dt);
      // Nur was steckt, schwankt mit. Die Plätze daneben stehen still.
      parts.filter(({ isOn, travel }) => isOn && travel === 1).forEach(({ root: figure }) => {
        const { y } = figure.position;
        figure.position.x += Math.sin(sway) * y;
        figure.rotation.z -= sway;
      });
      pole.root.rotation.z = -sway;
      const wanted = layout.height ? layout.height + (layout.hasHead ? -POLE.inside * layout.scale : POLE.above) : POLE.empty;
      poleHeight = poleHeight === null ? wanted : follow(poleHeight, wanted, 9, dt);
      pole.setHeight(poleHeight);
    }

    function moveCrumbs(dt) {
      crumbs.forEach((entry) => {
        entry.size = follow(entry.size, view.residues.has(entry.id) ? 1 : 0, 8, dt);
        entry.crumbs.forEach(({ mesh, offset }) => {
          mesh.visible = entry.size > 0.02;
          mesh.scale.setScalar(entry.size);
          const hop = view.isSounding && !isCalm ? Math.abs(Math.sin((view.beat + offset) * Math.PI)) * 0.16 : 0;
          mesh.position.y = towerParts.TOP + 0.08 + hop;
        });
      });
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      if (!view) return false;
      time += dt;
      isMoving = false;
      const layout = towerMap.stackUp(view.parts);
      parts.forEach((part) => { movePart(part, layout, dt); animatePart(part, dt); });
      moveTower(layout, dt);
      moveCrumbs(dt);
      const target = parts.find(({ id }) => id === view.target);
      const isPointing = pointer.update(target?.body ?? null, dt, { y: target ? towerMap.HEIGHTS[target.kind] / 2 - 0.35 : 0, z: 0.2 });
      stage.render(dt, Math.max(0, 1 - time / INTRO) ** 3);
      return isMoving || isPointing || time < INTRO + 0.2 || stage.isMoving();
    }

    return {
      frame: stage.measure, render, show,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Teils, für automatische Tests. */
      positionOf: (id) => stage.screenPosition(parts.find((part) => part.id === id).body),
    };
  }

  Studio.createTowerDevice = createTowerDevice;
})();
