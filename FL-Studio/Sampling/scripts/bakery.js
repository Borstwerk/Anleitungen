/* Die Klangbäckerei in 3D: Das Messer teilt den Laib, die Scheiben liegen auf dem Brett und hüpfen, wenn sie klingen. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { bakeryParts: parts, bread, kit, createStage, approach, limits, STEPS, MAX_SLICES } = Studio;

  const PLAY_KEY = { lift: 0.44, dip: 0.26 };
  const KEY = { up: 0.46, down: 0.24 };
  const SPEED = { size: 14, drop: 9, hop: 7, turn: 10, key: 14, open: 12, lift: 12, knob: 14 };
  const GAP = 0.19;
  const TRAY = 0.13; // Oberkante von Blech und Brett
  const KNIFE = { rest: 0.16, high: 2.5, duration: 1.1 };
  const TOAST = { thin: 0.14, perSecond: 0.75, most: 0.62 };
  const HOP = { toast: 0.75, loaf: 0.5, selected: 0.42 };
  const PIXELS_PER_STEP = { pitch: 9, tempo: 2.5 };
  const KNOB_SWEEP = 2.3; // Bogenmaß zu jeder Seite
  const INTRO_DURATION = 1.2;
  const REST = 0.002;
  const TURN = Math.PI;

  /**
   * @param {object} options
   * @param {object} options.handlers onChange, onPlay, onCut, onReverse, onPitch(steps), onTempo(steps), onSlice(index), onPlace(step)
   * @param {boolean} options.isCalm lässt Auftritt und Übergänge weg, für reduzierte Bewegung
   */
  function createBakery({ canvas, slot, handlers, isCalm }) {
    let machine = null;
    let loaf = null; // { recording, slices, crust }
    let board = new Array(STEPS).fill(null);
    let hand = { slice: 0, pitch: 0, isReversed: false };
    let tempo = 100;
    let isPlaying = false;
    let currentStep = null;
    let cutting = Infinity; // Sekunden seit dem Ansetzen des Messers
    let introTime = isCalm ? Infinity : 0;
    let clock = 0;

    /** Ziehen liefert Pixel, eingestellt werden ganze Schritte. */
    const remainders = { pitch: 0, tempo: 0 };
    function dial(name, pixels, report) {
      remainders[name] += pixels / PIXELS_PER_STEP[name];
      const steps = Math.trunc(remainders[name]);
      remainders[name] -= steps;
      if (steps) report(steps);
    }

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial({ action }, pixels) { dial(action, pixels, action === 'pitch' ? handlers.onPitch : handlers.onTempo); },
        onPress({ action, name }) {
          if (action === 'play') handlers.onPlay();
          if (action === 'cut') handlers.onCut();
          if (action === 'reverse') handlers.onReverse();
          if (action === 'slice') handlers.onSlice(name);
          if (action === 'place') handlers.onPlace(name);
        },
      },
    });

    /* ---------- Aufbau ---------- */

    function build(layout) {
      const root = new THREE.Group();
      const deck = new THREE.Group();
      deck.position.z = -(layout.front + layout.back) / 2;
      root.add(deck);
      const body = parts.createCase(layout);
      const places = parts.createPlaces(layout);
      const controls = parts.createControls(layout);
      const knife = parts.createKnife();
      const loafRoot = new THREE.Group();
      loafRoot.position.set(layout.loaf.left, TRAY, layout.loaf.z);
      const mouse = layout.mouse ? parts.createMouse() : null;
      if (mouse) {
        mouse.root.position.set(layout.mouse, 0, layout.bar + 0.1);
        mouse.root.rotation.y = -0.35;
        deck.add(mouse.root);
      }
      const labels = Array.from({ length: MAX_SLICES }, (_, index) => {
        const print = kit.createPrint(0.7, 0.5, (pen) => {
          pen.fillStyle = kit.COLORS.darkInk;
          kit.printText(pen, String(index + 1), 0, 0.15, 0.42, { weight: 850, align: 'center' });
        });
        print.position.set(0, 0.005, 1.17);
        loafRoot.add(print);
        return print;
      });
      const toasts = places.map((_, step) => {
        const { x, z } = parts.placePosition(layout, step);
        const group = new THREE.Group();
        group.position.set(x, TRAY + 0.03, z);
        group.visible = false;
        deck.add(group);
        return { group, body: null, top: null, content: null, size: 0, height: 0, hop: 0, turn: 0, thickness: 0.2, scale: 1 };
      });
      const tops = Array.from({ length: MAX_SLICES }, (_, index) => bread.createToastTop(layout.board.toast, index + 1).material);
      deck.add(
        body, ...places, loafRoot, knife.root, parts.createBarPrint(layout), parts.createBackPrint(layout), parts.createUnderside(layout), ...controls.roots,
      );
      return { layout, root, deck, places, controls, knife, loafRoot, mouse, labels, toasts, tops, slices: [], blockers: [...body.children] };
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
      machine.controls.playKey.showPlaying(isPlaying);
      const { layout } = machine;
      if (loaf) bake();
      const targets = [];
      machine.targets = targets;
      stage.show({
        root: machine.root,
        bounds: { width: layout.width + 0.2, depth: layout.front - layout.back, height: 1.45, top: isPortrait ? 1.4 : 1.7 },
        elevation: isPortrait ? 52 : 43,
        azimuth: isPortrait ? 14 : 20,
        targets, blockers: machine.blockers,
      });
      collectTargets();
    }

    function collectTargets() {
      const { targets, slices, places, toasts, knife, controls } = machine;
      if (!targets) return;
      targets.splice(0, targets.length, ...slices.map(({ mesh }) => mesh), ...places, ...toasts.map(({ body }) => body).filter(Boolean), ...knife.targets, ...controls.targets);
    }

    /* ---------- Laib ---------- */

    /** Baut den Laib aus den aktuellen Scheiben. Sie liegen zuerst dicht an dicht, das Messer trennt sie. */
    function bake() {
      const { layout, loafRoot } = machine;
      const { recording, slices, crust } = loaf;
      machine.slices.forEach(({ mesh }) => {
        loafRoot.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
      const total = recording.samples.length;
      const outline = bread.measureOutline(recording.samples);
      const breadLength = layout.loaf.length - (slices.length - 1) * GAP;
      machine.slices = slices.map(({ start, end }, index) => {
        const width = ((end - start) / total) * breadLength;
        const mesh = bread.createLoafSlice(outline, { from: start / total, to: end / total }, width, crust);
        mesh.userData = { action: 'slice', name: index, gesture: 'tap' };
        loafRoot.add(mesh);
        return { mesh, width, x: (start / total) * breadLength, open: 0, lift: 0, hop: 0, seconds: (end - start) / Studio.singer.RATE };
      });
      machine.toasts.forEach((toast) => { toast.content = null; });
      collectTargets();
    }

    /** Legt die passende Scheibe auf einen Platz oder nimmt sie weg. */
    function serve(toast, place) {
      const { layout, tops, slices } = machine;
      const isNew = toast.content?.slice !== place.slice;
      toast.content = place;
      toast.thickness = Math.min(TOAST.thin + slices[place.slice].seconds * TOAST.perSecond, TOAST.most);
      if (!toast.body || toast.crust !== loaf.crust) {
        toast.group.clear();
        toast.body?.geometry.dispose();
        toast.body?.material.dispose();
        toast.top?.geometry.dispose();
        toast.body = bread.createToast(layout.board.toast, loaf.crust);
        toast.body.userData = { action: 'place', name: machine.toasts.indexOf(toast), gesture: 'tap' };
        toast.top = new THREE.Mesh(new THREE.PlaneGeometry(layout.board.toast, layout.board.toast).rotateX(-Math.PI / 2), tops[place.slice]);
        toast.top.receiveShadow = true;
        toast.crust = loaf.crust;
        toast.group.add(toast.body, toast.top);
        collectTargets();
      }
      toast.top.material = tops[place.slice];
      if (isNew) toast.height = 1.4;
    }

    /* ---------- Zustand von außen ---------- */

    /** @param {{ recording, slices, crust: string }} next neuer Laib oder neuer Schnitt, das Messer legt los */
    function setLoaf(next) {
      const isSame = loaf?.slices === next.slices;
      loaf = next;
      if (isSame) return;
      bake();
      cutting = isCalm ? Infinity : 0;
    }

    function setBoard(next) { board = next; }
    function setHand(next) { hand = next; }
    function setTempo(value) { tempo = value; }

    function setPlaying(value) {
      if (value !== isPlaying) machine.controls.playKey.press = 1;
      isPlaying = value;
      if (!value) currentStep = null;
      machine.controls.playKey.showPlaying(value);
    }

    /** Ein Schritt ist gerade zu hören. */
    function showStep(step) {
      currentStep = step;
      const place = board[step];
      if (!place) return;
      machine.toasts[step].hop = 1;
      showSlice(place.slice);
    }

    function showSlice(index) {
      if (machine.slices[index]) machine.slices[index].hop = 1;
    }

    /* ---------- Bewegung ---------- */

    let motion = 0;
    function ease(value, target, speed, dt) {
      const next = isCalm ? target : approach(value, target, speed, dt);
      motion = Math.max(motion, Math.abs(target - next));
      return next;
    }

    /** Das Messer fährt von links nach rechts und hackt bei jedem Schnitt. Danach liegt es neben dem Laib. */
    function moveKnife(dt) {
      cutting += dt;
      const { knife, layout, slices } = machine;
      const progress = Math.min(cutting / KNIFE.duration, 1);
      const isBusy = progress < 1;
      const x = progress * layout.loaf.length;
      const passed = slices.filter((slice) => slice.x <= x).length;
      const strokes = Math.abs(Math.cos(progress * Math.PI * Math.max(slices.length - 1, 1)));
      const target = isBusy ? { x: layout.loaf.left + x, y: TRAY + 0.3 + strokes * KNIFE.high * 0.5 } : { x: layout.knife, y: KNIFE.rest };
      knife.root.position.x = ease(knife.root.position.x, target.x, isBusy ? 30 : 7, dt);
      knife.root.position.y = ease(knife.root.position.y, target.y, isBusy ? 40 : 7, dt);
      knife.root.position.z = layout.loaf.z;
      return { passed: isBusy ? passed : slices.length, isBusy };
    }

    function moveLoaf(dt, passed) {
      const { slices, labels } = machine;
      slices.forEach((slice, index) => {
        slice.open = ease(slice.open, index < passed ? 1 : 0, SPEED.open, dt);
        slice.lift = ease(slice.lift, index === hand.slice ? 1 : 0, SPEED.lift, dt);
        slice.hop = ease(slice.hop, 0, SPEED.hop, dt);
        slice.mesh.position.set(slice.x + index * GAP * slice.open, slice.lift * HOP.selected + slice.hop * HOP.loaf, 0);
        slice.mesh.material.emissiveIntensity = slice.hop * 0.5;
      });
      labels.forEach((print, index) => {
        const slice = slices[index];
        print.visible = Boolean(slice) && slice.open > 0.5;
        if (!slice) return;
        print.position.x = slice.x + index * GAP + slice.width / 2;
        print.scale.x = Math.min(1, slice.width / 0.5);
      });
    }

    function moveToasts(dt) {
      machine.toasts.forEach((toast, step) => {
        const place = board[step];
        const isServed = Boolean(place && machine.slices[place.slice]);
        if (isServed && toast.content !== place) serve(toast, place);
        if (!isServed) toast.content = null;
        toast.size = ease(toast.size, isServed ? 1 : 0, SPEED.size, dt);
        toast.height = ease(toast.height, 0, SPEED.drop, dt);
        toast.hop = ease(toast.hop, 0, SPEED.hop, dt);
        const { group, body, top } = toast;
        group.visible = toast.size > 0.02 && Boolean(body);
        if (!group.visible) return;
        toast.turn = ease(toast.turn, toast.content?.isReversed ? TURN : 0, SPEED.turn, dt);
        // Höher gestimmt ist auch kürzer, deshalb wird die Scheibe kleiner.
        toast.scale = ease(toast.scale, 2 ** (-(toast.content?.pitch ?? 0) / 28), SPEED.size, dt);
        group.position.y = TRAY + 0.03 + toast.height + toast.hop * HOP.toast;
        group.rotation.y = toast.turn;
        group.scale.set(toast.size * toast.scale, 1, toast.size * toast.scale);
        body.scale.y = toast.thickness;
        body.material.emissiveIntensity = toast.hop * 0.6;
        top.position.y = toast.thickness + 0.006;
      });
      machine.places.forEach((place, step) => { place.material.emissiveIntensity = step === currentStep ? 0.85 : 0; });
    }

    function moveControls(dt) {
      const { cutKey, reverseKey, playKey, knobs } = machine.controls;
      cutKey.press = ease(cutKey.press, 0, 10, dt);
      cutKey.cap.position.y = KEY.up + (KEY.down - KEY.up) * cutKey.press;
      reverseKey.level = ease(reverseKey.level, hand.isReversed ? 1 : 0, SPEED.key, dt);
      reverseKey.cap.position.y = KEY.up + (KEY.down - KEY.up) * reverseKey.level;
      reverseKey.material.emissiveIntensity = 0.3 * reverseKey.level;
      [cutKey.glow, reverseKey.glow].forEach((glow, index) => { glow.material.opacity = index ? 0.35 * reverseKey.level : 0; });
      const turnTo = (knob, { min, max }, value) => {
        knob.rotation.y = ease(knob.rotation.y, KNOB_SWEEP - ((value - min) / (max - min)) * 2 * KNOB_SWEEP, SPEED.knob, dt);
      };
      turnTo(knobs.pitch, limits.pitch, hand.pitch);
      turnTo(knobs.tempo, limits.tempo, tempo);
      playKey.press = ease(playKey.press, 0, 13, dt);
      playKey.cap.position.y = PLAY_KEY.lift - playKey.press * PLAY_KEY.dip;
    }

    function moveMouse() {
      if (machine.mouse) machine.mouse.head.rotation.x = isPlaying && !isCalm ? Math.abs(Math.sin(clock * (tempo / 60) * Math.PI)) * 0.22 : 0;
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      clock += dt;
      motion = 0;
      const { passed, isBusy } = moveKnife(dt);
      moveLoaf(dt, passed);
      moveToasts(dt);
      moveControls(dt);
      moveMouse();
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || isBusy || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setLoaf, setBoard, setHand, setTempo, setPlaying, showStep, showSlice,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Bedienteils, für automatische Tests. */
      partScreenPosition(kind, index) {
        const { controls, slices, places, knife } = machine;
        const { cutKey, reverseKey, playKey, knobs } = controls;
        const part = {
          play: playKey.cap, cut: cutKey.cap, reverse: reverseKey.cap, pitch: knobs.pitch, tempo: knobs.tempo, knife: knife.targets[1], slice: slices[index]?.mesh, place: places[index],
        }[kind];
        return stage.screenPosition(part, kind === 'slice' ? new THREE.Vector3(slices[index].width / 2, 0.4, 0.6) : undefined);
      },
    };
  }

  Studio.createBakery = createBakery;
})();
