/* Das Haus in 3D: fünf Fenster mit Rollläden, dahinter die Bewohner, oben die Takt-Uhr und rechts die Tür zum Export. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { houseParts: parts, houseSong, createHouseRoom, createStage, approach } = Studio;
  const { DEPTH } = parts;
  const { rooms, TEMPO } = houseSong;

  const PLAY_KEY = { lift: 0.44, dip: 0.26 };
  const SPEED = { shutter: 6, door: 5, parcel: 3.4, key: 13 };
  const DOOR_ANGLE = -1.75;
  const PIXELS_PER_BPM = 2.5;
  const SMOKE = { count: 5, life: 2.4, rise: 1.7 };
  const DELIVERY = { duration: 6, doorShut: 2.2 };
  const INTRO_DURATION = 1.2;
  const REST = 0.002;
  /** Das Hauptlicht der Bühne kommt von hinten. Das Haus steht deshalb verkehrt herum und die Kamera auf der anderen Seite. */
  const HALF_TURN = Math.PI;

  /**
   * @param {object} options
   * @param {object} options.handlers onChange, onPlay, onWindow(name), onKit(name), onClip({ track, clip }), onTempo(value), onExport
   * @param {boolean} options.isCalm lässt Auftritt und Übergänge weg, für reduzierte Bewegung
   */
  function createHouse({ canvas, slot, handlers, isCalm }) {
    let machine = null;
    let song = null;
    let open = new Set();
    let isPlaying = false;
    let position = null; // hörbare Stelle in Schritten, null heißt Pause
    let isClipping = false;
    let sinceDelivery = Infinity;
    let introTime = isCalm ? Infinity : 0;
    let tempoRest = 0;

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial(_, pixels) {
          tempoRest += pixels / PIXELS_PER_BPM;
          const steps = Math.trunc(tempoRest);
          tempoRest -= steps;
          if (steps) handlers.onTempo(Math.min(Math.max(song.tempo + steps, TEMPO.min), TEMPO.max));
        },
        onPress({ action, name }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'export') handlers.onExport();
          if (action === 'window') handlers.onWindow(name);
          if (action === 'kit') handlers.onKit(name);
          if (action === 'clip') handlers.onClip(name);
        },
      },
    });

    /* ---------- Aufbau ---------- */

    function build(layout) {
      const root = new THREE.Group();
      root.rotation.y = HALF_TURN;
      const deck = new THREE.Group();
      deck.position.z = -(layout.front + layout.back) / 2;
      root.add(deck);
      const ground = parts.createGround(layout);
      const shell = parts.createShell(layout);
      const clock = parts.createClockTower(layout.clock);
      const porch = parts.createPorch(layout);
      const desk = parts.createStartDesk(layout);
      const smoke = parts.createSmoke(layout.chimney, SMOKE.count);
      const units = rooms.map((room) => {
        const place = layout.rooms[room.name];
        const inside = createHouseRoom(room, place, { front: DEPTH.wall - 0.2, back: DEPTH.room });
        const shutter = parts.createShutter(room, place);
        deck.add(inside.root, shutter.root, parts.createSign(room, place));
        return { room, inside, shutter, lift: open.has(room.name) ? 1 : 0 };
      });
      deck.add(
        ground, shell, clock.root, porch.root, desk.root, ...smoke.map(({ mesh }) => mesh), ...parts.createBushes(layout.bushes),
        parts.createBackDoor(layout), parts.createUnderside(layout),
      );
      return {
        layout, root, units, clock, porch, desk, smoke,
        targets: [...units.flatMap(({ inside, shutter }) => [...inside.targets, ...shutter.targets]), ...clock.targets, ...porch.targets, desk.key.cap],
        blockers: [...ground.children, ...shell.children, desk.blocker],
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
      machine.desk.key.showPlaying(isPlaying);
      if (song) machine.units.forEach(({ inside }) => inside.show?.(song));
      stage.show({
        root: machine.root,
        bounds: { width: layout.width + 0.2, depth: layout.front - layout.back, height: 1.45, top: layout.house.ridge + 0.5 },
        elevation: 11,
        azimuth: 180 + (isPortrait ? 11 : 14),
        targets: machine.targets, blockers: machine.blockers,
      });
    }

    /* ---------- Zustand von außen ---------- */

    function setSong(next) {
      song = next;
      machine?.units.forEach(({ inside }) => inside.show?.(song));
    }

    function setOpen(next) { open = next; }

    function setPlaying(value) {
      if (value !== isPlaying) machine.desk.key.press = 1;
      isPlaying = value;
      machine.desk.key.showPlaying(value);
      if (value) return;
      position = null;
      machine.units.forEach(({ inside }) => inside.hit?.([], null));
    }

    /** Ein Schritt ist gerade zu hören. */
    function showStep({ place, sounds }) {
      machine.units.forEach(({ inside }) => inside.hit?.(sounds, place));
      if (place % 4 === 0) puff();
    }

    function puff() {
      const oldest = machine.smoke.reduce((a, b) => (a.age > b.age ? a : b));
      oldest.age = 0;
    }

    /** Die Tür geht auf und das Paket rutscht heraus. */
    function deliver() { sinceDelivery = 0; }

    /* ---------- Bewegung ---------- */

    let motion = 0;
    function ease(value, target, speed, dt) {
      const next = isCalm ? target : approach(value, target, speed, dt);
      motion = Math.max(motion, Math.abs(target - next));
      return next;
    }

    function moveWindows(dt) {
      const scene = { ease, position, isPlaying, isClipping, isArranged: open.has('playlist') };
      machine.units.forEach((unit) => {
        const { room, inside, shutter } = unit;
        unit.lift = ease(unit.lift, open.has(room.name) ? 1 : 0, SPEED.shutter, dt);
        shutter.move(unit.lift);
        inside.root.visible = unit.lift > 0.01;
        inside.move?.(isCalm ? 1 : dt, scene);
      });
    }

    function movePorch(dt) {
      sinceDelivery += dt;
      const { hinge, parcel, path } = machine.porch;
      const isOut = sinceDelivery < DELIVERY.duration;
      const isDoorOpen = sinceDelivery < DELIVERY.doorShut;
      hinge.rotation.y = ease(hinge.rotation.y, isDoorOpen ? DOOR_ANGLE : 0, SPEED.door, dt);
      const isLeaving = isOut && sinceDelivery > 0.35;
      parcel.position.x = path.x;
      parcel.position.y = 0.06;
      parcel.position.z = isLeaving ? ease(parcel.position.z, path.outside, SPEED.parcel, dt) : path.inside;
      parcel.visible = isOut;
      return isOut;
    }

    function moveSmoke(dt) {
      let isRising = false;
      machine.smoke.forEach((puffed) => {
        puffed.age += dt;
        const life = puffed.age / SMOKE.life;
        const { mesh, base } = puffed;
        mesh.visible = life < 1 && !isCalm;
        if (!mesh.visible) return;
        isRising = true;
        mesh.position.y = base.y + life * SMOKE.rise;
        mesh.position.x = base.x + Math.sin(life * 4) * 0.25;
        mesh.scale.setScalar(Math.sin(Math.min(life * 1.15 + 0.12, 1) * Math.PI) * 0.95 + 0.01);
      });
      return isRising;
    }

    function moveControls(dt) {
      const { clock, desk } = machine;
      clock.hand.rotation.z = position === null ? 0 : -(position / houseSong.STEPS_PER_BAR) * Math.PI * 2;
      desk.key.press = ease(desk.key.press, 0, SPEED.key, dt);
      desk.key.cap.position.y = PLAY_KEY.lift - desk.key.press * PLAY_KEY.dip;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      motion = 0;
      moveWindows(dt);
      const isDelivering = movePorch(dt);
      const isSmoking = moveSmoke(dt);
      moveControls(dt);
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || isDelivering || isSmoking || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setSong, setOpen, setPlaying, showStep, deliver,
      /** @param {number} next Stelle mit Nachkommastellen, damit Uhr und Dackel fließend laufen */
      setPosition(next) { position = next; },
      setClipping(value) { isClipping = value; },
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(kind, index) {
        const { units, clock, porch, desk } = machine;
        const unit = units.find(({ room }) => room.name === index);
        const part = {
          play: () => desk.key.cap, tempo: () => clock.targets[0], door: () => porch.hinge.children[0], shutter: () => unit.shutter.targets[0],
          kit: () => units[0].inside.targets.find((node) => node.userData.name === index), room: () => unit.inside.targets[0],
          clip: () => units[3].inside.targets.filter((node) => node.userData.action === 'clip')[index],
        }[kind]();
        return stage.screenPosition(part);
      },
    };
  }

  Studio.createHouse = createHouse;
})();
