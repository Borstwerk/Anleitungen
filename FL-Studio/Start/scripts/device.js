/*
 * Die Lernmaschine: setzt die Bauteile zusammen und bewegt Tasten, Lampen und Drehknopf.
 * Kennt weder Song noch Lernstand. Eingaben meldet sie über `handlers`.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { machineParts, kit, createStage, createMachineKey, moveMachineKey, isMachineKeyMoving } = Studio;
  const { degToRad } = THREE.MathUtils;

  const INTRO_STAGGER = 0.045;
  const INTRO_DURATION = 0.55;
  const TEMPO_RANGE = { min: 90, max: 140 };
  const TEMPO_PER_PIXEL = 0.25;

  /** `isCalm` lässt Auftritt und Kamerabewegung weg, für reduzierte Bewegung. */
  function createDevice({ canvas, slot, keys, handlers, isCalm }) {
    const display = Studio.createMachineDisplay();
    let machine = null;
    let introTime = isCalm ? Infinity : 0;
    let isPlaying = false;
    let hovered = null;
    let focused = null;

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: (target) => { hovered = keyFor(target); },
        onPress: (target) => (target.action === 'play' ? handlers.onPlay() : handlers.onStation(target.index)),
        onDial: (_, pixels) => handlers.onTempoDrag(pixels * TEMPO_PER_PIXEL),
      },
    });

    function keyFor(target) {
      if (target?.action === 'station') return machine.stationKeys[target.index];
      return target?.action === 'play' ? machine.playKey : null;
    }

    /* ---------- Aufbau ---------- */

    function buildMachine(layout) {
      const root = new THREE.Group();
      const screen = machineParts.createScreen(layout.display, display.canvas);
      const knob = kit.createKnob(layout.knob);
      const body = machineParts.createBody(layout);
      root.add(body, screen.group, knob);
      root.add(machineParts.createFaceplate(layout, keys), machineParts.createBackPanel(layout), machineParts.createUnderside(layout));
      if (layout.speaker) root.add(machineParts.createSpeaker(layout.speaker));

      const stationKeys = keys.map((key, index) => {
        const part = machineParts.createStationKey(key, index, layout.keySize);
        return placeKey(root, part, layout.keys[index], { action: 'station', gesture: 'press', index });
      });
      const playKey = placeKey(root, kit.createPlayKey(layout.keySize), layout.play, { action: 'play', gesture: 'press' });
      playKey.showPlaying(isPlaying);
      knob.children.forEach((mesh) => { mesh.userData = { action: 'tempo', gesture: 'dial' }; });
      return { layout, root, body, screen, knob, stationKeys, playKey };
    }

    function placeKey(parent, part, { x, z }, target) {
      part.root.position.set(x, 0, z);
      part.cap.userData = target;
      parent.add(part.root);
      return createMachineKey(part);
    }

    /** Passt das Gerät an den Platz an. Im Hochformat entsteht ein eigenes Gerät mit 4 × 4 Tasten. */
    function frame() {
      const { width, height } = slot.getBoundingClientRect();
      if (!width) return;
      const isPortrait = width / height < 1.05;
      if (machine?.layout.isPortrait === isPortrait) {
        stage.measure();
        return;
      }
      const previous = machine;
      machine = buildMachine(Studio.createMachineLayout(isPortrait));
      if (previous) setStations(previous.stationKeys);
      const { layout, root, body, screen, knob, stationKeys, playKey } = machine;
      stage.show({
        root,
        bounds: { width: layout.width, depth: layout.depth, height: layout.height, top: 0.4 },
        elevation: isPortrait ? 62 : 52,
        azimuth: isPortrait ? 0 : -10,
        targets: [...[...stationKeys, playKey].map((key) => key.cap), ...knob.children],
        blockers: [...body.children, ...screen.group.children],
      });
    }

    /* ---------- Zustand von außen ---------- */

    function setStations(states) {
      states.forEach(({ isOn, isDone }, index) => Object.assign(machine.stationKeys[index], { isOn, isDone }));
    }

    const hit = (index, velocity) => Studio.hitMachineKey(machine.stationKeys[index], velocity);

    function setPlaying(value) {
      isPlaying = value;
      machine.playKey.showPlaying(value);
      machine.playKey.press = 1;
    }

    function setTempo(tempo) {
      const share = (tempo - TEMPO_RANGE.min) / (TEMPO_RANGE.max - TEMPO_RANGE.min);
      machine.knob.rotation.y = degToRad(135 - share * 270);
    }

    function showOnDisplay(view) {
      display.draw(view);
      machine.screen.texture.needsUpdate = true;
    }

    /* ---------- Bewegung ---------- */

    function introOffset(index) {
      const progress = (introTime - index * INTRO_STAGGER) / INTRO_DURATION;
      if (progress >= 1) return 0;
      if (progress <= 0) return 7;
      return 7 * (1 - progress) ** 3;
    }

    function moveKey(key, order, dt) {
      const isFocused = key === focused;
      moveMachineKey(key, { offset: introOffset(order), isRaised: key === hovered || isFocused, isFocused }, dt);
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      introTime += dt;
      machine.stationKeys.forEach((key, index) => moveKey(key, index, dt));
      moveKey(machine.playKey, 0, dt);
      stage.render(dt, Math.max(0, 1 - introTime / 1.5) ** 3);
      return isMoving();
    }

    function isMoving() {
      const introLength = keys.length * INTRO_STAGGER + 1.5;
      return introTime < introLength || stage.isMoving() || [...machine.stationKeys, machine.playKey].some(isMachineKeyMoving);
    }

    frame();

    return {
      frame, render, hit, setStations, setPlaying, setTempo, showOnDisplay,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      setFocus: (index) => { focused = index === null ? null : machine.stationKeys[index]; },
      keyPosition: (index) => stage.screenPosition(machine.stationKeys[index].cap),
    };
  }

  Object.assign(Studio, { createDevice, TEMPO_RANGE });
})();
