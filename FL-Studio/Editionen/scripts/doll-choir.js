/* Die vier Puppen auf der Bühne: Sie singen, stecken sich ineinander und schlafen, wenn sie nicht zur Edition gehören. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { editions, nesting, dollParts, createStage, approach } = Studio;
  const { SCALES, DOLL, width, nestingAt } = nesting;

  const FLOOR = -1.7;
  const NEST_SPEED = 1 / 0.95; // Schritte pro Sekunde
  const SPEED = { awake: 7, mouth: 30, sway: 5, hover: 12 };
  const ASLEEP = { back: 1.15, nod: 0.13, shade: 0.42 };
  const MOUTH = { closed: 0.24, open: 3.1 };
  const EYES_CLOSED = 0.16; // darunter zeigen sich Wimpern statt Augen
  const SWAY = 0.055; // Radiant, wie ein Stehaufmännchen
  const JUMP = 0.16;
  const INTRO_DURATION = 1.1;
  const REST = 0.002;

  /** @param {{ handlers: { onChange, onDoll(id: string) } }} options */
  function createDollChoir({ canvas, slot, handlers, isCalm }) {
    let model = null;
    let scene = { count: editions.length, isNested: false }; // `count` Puppen gehören zur gewählten Edition
    let progress = 0;
    let center = nestingAt(0).center;
    let song = null; // { beat, mouths, isStuttering }, solange es spielt
    let sway = 0;
    let introTime = isCalm ? Infinity : 0;
    let time = 0;
    let motion = 0;

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange, onDial: () => {}, onPress: ({ id }) => handlers.onDoll(id),
        onHover: (target) => model.dolls.forEach((doll) => { doll.isHovered = doll.id === target?.id; }),
      },
    });

    function build() {
      const root = new THREE.Group();
      root.position.y = FLOOR;
      root.rotation.y = Math.PI; // Das Hauptlicht kommt von hinten, also schauen die Puppen dorthin.
      const dolls = editions.map((edition, index) => {
        const next = editions[index + 1];
        const doll = dollParts.createDoll(edition, next ? ['steckt in', next.name] : ['darin steckt', 'alles'], index + 1);
        doll.root.scale.setScalar(SCALES[index]);
        doll.shells.forEach((mesh) => Object.assign(mesh.userData, { action: 'doll', gesture: 'tap', id: edition.id }));
        root.add(doll.root);
        return { ...doll, id: edition.id, awake: 1, open: 0, hover: 0 };
      });
      return { root, dolls };
    }

    function frame() {
      if (!slot.getBoundingClientRect().width) return;
      if (model) {
        stage.measure();
        return;
      }
      model = build();
      stage.show({
        root: model.root,
        bounds: { width: width + 0.3, depth: 2 * DOLL.radius, height: -FLOOR, top: DOLL.height + FLOOR + 0.1 },
        elevation: 11, azimuth: 180 - 8,
        targets: model.dolls.flatMap(({ shells }) => shells), blockers: [],
      });
    }

    /* ---------- Bewegung ---------- */

    function ease(value, target, speed, dt) {
      const eased = isCalm ? target : approach(value, target, speed, dt);
      const result = Math.abs(target - eased) < REST ? target : eased;
      motion = Math.max(motion, Math.abs(target - result));
      return result;
    }

    function moveNesting(dt) {
      const target = scene.isNested ? scene.count - 1 : 0;
      if (progress === target) return;
      const way = target - progress;
      progress = isCalm ? target : progress + Math.sign(way) * Math.min(Math.abs(way), NEST_SPEED * dt);
      motion = 1;
    }

    /** Eine Puppe singt für alle mit, die in ihr stecken. */
    function voiceOf(index, isInside) {
      if (!song || isInside) return 0;
      const first = scene.isNested && index === scene.count - 1 ? 0 : index;
      return Math.max(...editions.slice(first, index + 1).map(({ id }) => song.mouths[id]));
    }

    function moveDoll(doll, index, { x, y, lid, isInside }, dt) {
      const isMember = index < scene.count;
      doll.awake = ease(doll.awake, isMember ? 1 : 0, SPEED.awake, dt);
      doll.open = ease(doll.open, isMember ? voiceOf(index, isInside) : 0, SPEED.mouth, dt);
      doll.hover = ease(doll.hover, doll.isHovered ? 1 : 0, SPEED.hover, dt);
      const asleep = 1 - doll.awake;
      const scale = SCALES[index];
      const beat = song?.beat ?? 0;
      const swing = Math.sin(beat * Math.PI + index * 0.5) * SWAY * sway * doll.awake;
      const isMoving = progress % 1 !== 0;
      const jump = index === 0 && !isMoving && !isInside ? Math.abs(Math.sin(beat * Math.PI)) * JUMP * sway * doll.awake : 0;

      doll.root.visible = !isInside;
      doll.root.position.set(x - center, y + jump, -ASLEEP.back * asleep);
      doll.root.rotation.set(ASLEEP.nod * asleep, 0, isMoving ? 0 : swing);
      const rattle = song?.isStuttering && index >= 2 && isMember && !isInside ? Math.abs(Math.sin(time * 48)) * 0.16 : 0;
      doll.lid.position.set(0, (lid.y / scale) + rattle * sway + doll.hover * 0.07, -lid.z / scale);
      doll.lid.rotation.x = lid.tilt;
      doll.eyes.forEach((eye) => { eye.scale.y = Math.max(doll.awake, EYES_CLOSED); eye.visible = doll.awake > EYES_CLOSED; });
      doll.lashes.forEach((lash) => { lash.visible = doll.awake <= EYES_CLOSED; });
      doll.mouth.scale.y = 0.03 * (MOUTH.closed * 4 + MOUTH.open * doll.open);
      doll.mouth.scale.x = 0.13 - 0.035 * doll.open;
      doll.paint.color.setScalar(1 - ASLEEP.shade * asleep);
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      time += dt;
      motion = 0;
      sway = isCalm ? 0 : ease(sway, song ? 1 : 0, SPEED.sway, dt);
      moveNesting(dt);
      const state = nestingAt(progress);
      center = state.center;
      model.dolls.forEach((doll, index) => moveDoll(doll, index, state.dolls[index], dt));
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render,
      /** @param {{ count: number, isNested: boolean }} next */
      setScene(next) { scene = next; },
      /** @param {{ beat: number, mouths: Record<string, number>, isStuttering: boolean } | null} next */
      setSong(next) { song = next; },
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      get progress() { return progress; },
      /** Bildschirmposition einer Puppe, für automatische Tests. */
      dollScreenPosition: (index) => stage.screenPosition(model.dolls[index].root, new THREE.Vector3(0, 1.4, DOLL.radius)),
    };
  }

  Studio.createDollChoir = createDollChoir;
})();
