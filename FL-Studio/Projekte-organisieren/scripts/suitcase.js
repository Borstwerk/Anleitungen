/* Der Koffer in 3D: Gepäck springt hinein und heraus, auf Reisen dreht sich der Bahnsteig einmal um die Welt. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { caseParts: parts, luggage, createCaseItem, createStage, approach } = Studio;
  const { items, trips, HOME_SIGN, findTrip } = luggage;

  const HALF_TURN = Math.PI; // Das Hauptlicht kommt von hinten, deshalb steht alles verkehrt herum. Siehe Haus im Grundkurs.
  const LID = { open: -1.86, closed: 0 };
  const SPEED = { hop: 3.4, lid: 7, key: 13, show: 9 };
  const HOP_HEIGHT = 2.6;
  const PLAY_KEY = { lift: 0.44, dip: 0.26 };
  /** Ablauf einer Reise in Sekunden: Deckel zu, Fahrt, Ankunft. */
  const TRAVEL = { closing: 0.55, turning: 1.7, total: 2.4, hops: 5, hop: 0.34, tilt: 0.07 };
  const INTRO_DURATION = 1.2;
  const DECAY = 7;
  const REST = 0.002;

  const smooth = (value) => value * value * (3 - 2 * value);
  const clamp01 = (value) => Math.min(Math.max(value, 0), 1);

  /**
   * @param {object} options
   * @param {object} options.handlers onChange, onPlay, onItem(name), onProject, onTravel, onExport, onArrive
   */
  function createSuitcaseDevice({ canvas, slot, handlers, isCalm }) {
    let machine = null;
    let travel = luggage.createTravel(); // Zustand am angezeigten Ort
    let arrival = luggage.arrive(travel);
    let next = null; // Zustand am Ziel, solange die Reise läuft
    let journey = Infinity; // Sekunden seit der Abfahrt
    let title = '';
    let isPlaying = false;
    let introTime = isCalm ? Infinity : 0;

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial: () => {},
        onPress({ action, name }) {
          if (action === 'play') handlers.onPlay();
          if (journey < TRAVEL.total) return;
          if (action === 'item') handlers.onItem(name);
          if (action === 'project') handlers.onProject();
          if (action === 'travel') handlers.onTravel();
          if (action === 'export') handlers.onExport();
        },
      },
    });

    /* ---------- Aufbau ---------- */

    function build(layout) {
      const root = new THREE.Group();
      root.rotation.y = HALF_TURN;
      const deck = new THREE.Group();
      deck.position.z = -(layout.front + layout.back) / 2;
      const turntable = new THREE.Group();
      turntable.add(deck);
      root.add(turntable);
      const platform = parts.createPlatform(layout);
      const signs = parts.createSigns(layout, [HOME_SIGN, ...trips.map(({ sign }) => sign)]);
      const suitcase = parts.createSuitcase(layout.case);
      const bag = parts.createBag(layout.bag);
      const key = parts.createStartKey(layout.play);
      const units = items.map((item) => {
        const place = layout.addresses[item.name];
        const address = parts.createAddress(item, place);
        const figure = createCaseItem(item);
        const packed = travel.packed.includes(item.name) ? 1 : 0;
        const slotAt = layout.slots[item.name];
        deck.add(address.root, figure.root);
        return {
          item, address, figure, packed, size: 1, gap: 0, pulse: 0,
          from: new THREE.Vector3(place.x, parts.PEDESTAL, place.z),
          to: slotAt && new THREE.Vector3(layout.case.x + slotAt.x, parts.CASE.floor, layout.case.z + slotAt.z),
        };
      });
      deck.add(...platform, ...signs.values(), suitcase.root, bag.root, key.root, parts.createBackText(layout), parts.createUnderside(layout));
      return {
        layout, root, turntable, deck, signs, suitcase, bag, key, units, tag: null, bagSize: 0,
        targets: [...units.flatMap(({ figure }) => figure.targets), ...suitcase.targets, ...suitcase.sheet.children, ...bag.targets, key.cap],
        blockers: [...platform, ...units.map(({ address }) => address.crate)],
      };
    }

    function frame() {
      const { width, height } = slot.getBoundingClientRect();
      if (!width) return;
      const isPortrait = width / height < 1.05;
      if (machine?.layout.isPortrait === isPortrait) {
        stage.measure();
        return;
      }
      machine = build(parts.createLayout(isPortrait));
      const { layout } = machine;
      machine.key.showPlaying(isPlaying);
      renderTag();
      stage.show({
        root: machine.root,
        bounds: { width: layout.width, depth: layout.front - layout.back, height: 1.45, top: 4.4 },
        elevation: isPortrait ? 34 : 25,
        azimuth: 180 + (isPortrait ? 6 : 9),
        targets: machine.targets, blockers: machine.blockers,
      });
    }

    function renderTag() {
      const { suitcase, tag } = machine;
      if (tag) {
        suitcase.root.remove(tag);
        tag.traverse((node) => { node.geometry?.dispose(); node.material?.map?.dispose(); node.material?.dispose(); });
      }
      machine.tag = parts.createTag(title);
      machine.tag.position.set(0, suitcase.tagAt.y, suitcase.tagAt.z);
      suitcase.root.add(machine.tag);
    }

    /* ---------- Zustand von außen ---------- */

    function settle(state) {
      travel = state;
      arrival = luggage.arrive(state);
    }

    /** Übernimmt den neuen Stand. Wechselt der Ort, wird erst gereist. */
    function setTravel(state) {
      if (state.trip === (next ?? travel).trip) {
        if (next) next = state; else settle(state);
        return;
      }
      if (isCalm) {
        settle(state);
        return;
      }
      next = state;
      journey = 0;
    }

    function setTitle(text) {
      if (text === title) return;
      title = text;
      if (machine) renderTag();
    }

    function setPlaying(value) {
      if (value !== isPlaying) machine.key.press = 1;
      isPlaying = value;
      machine.key.showPlaying(value);
    }

    /** Ein Schritt ist gerade zu hören. */
    function showStep({ sounds }) {
      machine.units.forEach((unit) => { if (sounds.some(({ item }) => item === unit.item.name)) unit.pulse = 1; });
      if (sounds.some(({ item }) => item === 'project')) sheetPulse = 1;
      if (arrival.isRecording && sounds.length) bagPulse = 1;
    }
    let sheetPulse = 0;
    let bagPulse = 0;

    /* ---------- Bewegung ---------- */

    let motion = 0;
    function ease(value, target, speed, dt) {
      const eased = isCalm ? target : approach(value, target, speed, dt);
      const result = Math.abs(target - eased) < REST ? target : eased;
      motion = Math.max(motion, Math.abs(target - result));
      return result;
    }

    function moveJourney(dt) {
      const isTravelling = journey < TRAVEL.total;
      const { turntable, suitcase } = machine;
      journey += dt;
      const ride = clamp01((journey - TRAVEL.closing) / TRAVEL.turning);
      // Der Ort wechselt, während der Bahnsteig einem den Rücken zeigt.
      if (next && ride >= 0.5) {
        settle(next);
        next = null;
      }
      turntable.rotation.y = isTravelling ? smooth(ride) * Math.PI * 2 : 0;
      const beat = ride * TRAVEL.hops * Math.PI;
      const isRiding = ride > 0 && ride < 1;
      suitcase.root.position.y = isRiding ? Math.abs(Math.sin(beat)) * TRAVEL.hop : 0;
      suitcase.root.rotation.z = isRiding ? Math.sin(beat) * TRAVEL.tilt : 0;
      const isShut = (isTravelling && ride < 1) || arrival.isLocked;
      suitcase.lid.rotation.x = ease(suitcase.lid.rotation.x, isShut ? LID.closed : LID.open, SPEED.lid, dt);
      suitcase.lock.visible = arrival.isLocked;
      machine.signs.forEach((print, text) => { print.visible = text === (findTrip(travel.trip)?.sign ?? HOME_SIGN); });
      return isTravelling;
    }

    function moveUnit(unit, dt) {
      const { item, figure, address, from, to } = unit;
      const isPacked = travel.packed.includes(item.name);
      // Im verschlossenen Koffer schläft alles, draußen steht am nächsten Tag noch alles an seinem Platz.
      const isPresent = arrival.isLocked || arrival.alive.has(item.name);
      unit.packed = ease(unit.packed, isPacked ? 1 : 0, SPEED.hop, dt);
      unit.size = ease(unit.size, isPresent ? 1 : 0, SPEED.show, dt);
      unit.gap = ease(unit.gap, isPresent ? 0 : 1, SPEED.show, dt);
      unit.pulse *= Math.exp(-DECAY * dt);

      const way = smooth(unit.packed);
      if (to) figure.root.position.lerpVectors(from, to, way); else figure.root.position.copy(from);
      figure.root.position.y += Math.sin(way * Math.PI) * HOP_HEIGHT;
      if (isPacked && way === 1) figure.root.position.y += machine.suitcase.root.position.y;
      figure.root.scale.setScalar(Math.max(unit.size, 0.001) * (1 - way * 0.1));
      figure.body.scale.set(1 + unit.pulse * 0.07, 1 - unit.pulse * 0.12, 1 + unit.pulse * 0.07);
      figure.body.rotation.z = unit.pulse * 0.05;
      address.note.scale.setScalar(Math.max(unit.gap, 0.001));
      address.note.rotation.z = -0.08 * unit.gap;
    }

    function moveDetails(dt) {
      const { bag, key, suitcase } = machine;
      sheetPulse *= Math.exp(-DECAY * dt);
      bagPulse *= Math.exp(-DECAY * dt);
      suitcase.sheet.scale.setScalar(1 + sheetPulse * 0.045);
      machine.bagSize = ease(machine.bagSize, travel.hasExport ? 1.05 : 0.6, SPEED.show, dt);
      bag.root.scale.setScalar(machine.layout.bag.size * machine.bagSize * (1 + bagPulse * 0.08));
      key.press = ease(key.press, 0, SPEED.key, dt);
      key.cap.position.y = PLAY_KEY.lift - key.press * PLAY_KEY.dip;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      motion = 0;
      const isTravelling = moveJourney(dt);
      machine.units.forEach((unit) => moveUnit(unit, dt));
      moveDetails(dt);
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || isTravelling || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setTravel, setTitle, setPlaying, showStep,
      travelTime: isCalm ? 0 : TRAVEL.total,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(kind, name) {
        const { units, suitcase, bag, key } = machine;
        const part = {
          play: () => key.cap, item: () => units.find(({ item }) => item.name === name).figure.targets[0],
          travel: () => suitcase.targets[0], project: () => suitcase.sheet.children[0], export: () => bag.targets[0],
        }[kind]();
        return stage.screenPosition(part);
      },
    };
  }

  Studio.createSuitcaseDevice = createSuitcaseDevice;
})();
