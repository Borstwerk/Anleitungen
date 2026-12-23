/*
 * Die Rhythmus-Platte: ein Takt als drehende Scheibe. Jeder Stift ist ein Schlag, seine Höhe die Lautstärke.
 * Swing und Shift rücken die Stifte neben die Rasterlinien. Eingaben meldet sie über `handlers`.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { drumTracks, groove: rules, kit, turntableParts: parts, createStage, approach } = Studio;
  const { degToRad } = THREE.MathUtils;

  const KEY_SIZE = 1.5;
  const KEY_LIFT = 0.44;
  const DISC_LEVEL = 0.34;
  const TEMPO_PER_PIXEL = 0.4;
  const INTRO_DURATION = 1.1;
  const WHITE = new THREE.Color('#ffffff');

  /** `isCalm` lässt Auftritt und Kamerabewegung weg, für reduzierte Bewegung. */
  function createTurntable({ canvas, slot, tempoRange, handlers, isCalm }) {
    const label = parts.createLabel();
    const colors = drumTracks.map(({ color }) => new THREE.Color(color));
    let table = null;
    let pins = [];
    let introTime = isCalm ? Infinity : 0;
    let isPlaying = false;

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onDial: (_, pixels) => handlers.onTempoDrag(pixels * TEMPO_PER_PIXEL),
        onPress(target) {
          if (target.action === 'play') handlers.onPlay();
          const cell = cellFor(target);
          if (cell) handlers.onStep(drumTracks[cell.track].id, cell.step);
        },
        onHover: (target) => showMarker(cellFor(target)),
      },
    });

    function cellFor(target) {
      if (target?.action === 'pin') return pins[target.instanceId];
      if (target?.action !== 'disc') return null;
      const { x, z } = table.disc.group.worldToLocal(target.point.clone());
      return parts.cellAt(x, z);
    }

    function showMarker(cell) {
      table.marker.visible = Boolean(cell);
      if (!cell) return;
      const { x, z } = parts.cellPosition(cell.track, cell.step);
      Object.assign(table.marker.position, { x, z });
    }

    /* ---------- Aufbau ---------- */

    function build(layout) {
      const root = new THREE.Group();
      const body = parts.createCase(layout);
      const disc = parts.createDisc();
      const arm = parts.createArm();
      const marker = parts.createMarker();
      const pinMesh = parts.createPins();
      const knob = kit.createKnob(layout.knob);
      const playKey = kit.createPlayKey(KEY_SIZE);
      playKey.root.position.set(layout.play.x, 0, layout.play.z);
      playKey.showPlaying(isPlaying);
      playKey.press = 0;

      disc.group.position.set(layout.disc.x, DISC_LEVEL, layout.disc.z);
      arm.group.position.set(layout.disc.x, DISC_LEVEL, layout.disc.z);
      disc.group.add(label.mesh, marker, pinMesh);
      root.add(body, parts.createCasePrint(layout), parts.createUnderside(), disc.group, arm.group, knob, playKey.root);

      disc.vinyl.userData = { action: 'disc', gesture: 'tap' };
      pinMesh.userData = { action: 'pin', gesture: 'tap' };
      playKey.cap.userData = { action: 'play', gesture: 'press' };
      knob.children.forEach((mesh) => { mesh.userData = { action: 'tempo', gesture: 'dial' }; });
      return { layout, root, body, disc, arm, marker, pinMesh, knob, playKey };
    }

    function frame() {
      const { width, height } = slot.getBoundingClientRect();
      if (!width) return;
      const isPortrait = width / height < 1;
      if (table?.layout.isPortrait === isPortrait) {
        stage.measure();
        return;
      }
      // Der Aufkleber bleibt beim Umbau erhalten, die übrigen Teile entstehen neu.
      label.mesh.removeFromParent();
      table = build(parts.createLayout(isPortrait));
      const { layout, root, body, disc, arm, pinMesh, knob, playKey } = table;
      stage.show({
        root,
        bounds: { width: layout.width, depth: layout.depth, height: 1.5, top: 0.6 },
        elevation: isPortrait ? 60 : 50,
        azimuth: isPortrait ? 0 : -16,
        targets: [disc.vinyl, pinMesh, playKey.cap, ...knob.children],
        blockers: [...body.children, arm.beam, arm.post],
      });
    }

    /* ---------- Zustand von außen ---------- */

    function setGroove(groove, title) {
      pins = drumTracks.flatMap(({ id }, track) => groove.rows[id].flatMap(({ level, roll }, step) => {
        if (!level) return [];
        return Array.from({ length: roll }, (_, index) => ({
          track, step,
          position: parts.cellPosition(track, step + rules.offsetOf(groove, id, step) + index / roll),
          radius: roll > 1 ? parts.PIN.radius * 0.46 : parts.PIN.radius,
          height: parts.PIN.base + parts.PIN.reach * rules.LEVELS[level].velocity,
          flash: 0,
        }));
      }));
      table.pinMesh.count = pins.length;
      placePins();
      label.draw(title, `${Math.round(groove.tempo)} BPM`);
      const share = (groove.tempo - tempoRange.min) / (tempoRange.max - tempoRange.min);
      table.knob.rotation.y = degToRad(135 - share * 270);
    }

    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();

    function placePins() {
      const rise = isCalm ? 1 : Math.min(1, introTime / INTRO_DURATION);
      const grow = 1 - (1 - rise) ** 3;
      pins.forEach(({ track, position, radius, height, flash }, index) => {
        matrix.makeScale(radius, Math.max(0.01, height * grow), radius).setPosition(position.x, 0, position.z);
        table.pinMesh.setMatrixAt(index, matrix);
        table.pinMesh.setColorAt(index, color.lerpColors(colors[track], WHITE, flash * 0.75));
      });
      table.pinMesh.instanceMatrix.needsUpdate = true;
      if (table.pinMesh.instanceColor) table.pinMesh.instanceColor.needsUpdate = true;
      table.pinMesh.computeBoundingSphere(); // Für die Zeigerauswahl.
    }

    function hit(trackId, step, velocity) {
      const track = drumTracks.findIndex(({ id }) => id === trackId);
      table.arm.lamps[track].material.emissiveIntensity = 0.6 + 2.2 * velocity;
      pins.forEach((pin) => { if (pin.track === track && pin.step === step) pin.flash = 1; });
    }

    function setPlaying(value) {
      isPlaying = value;
      table.playKey.showPlaying(value);
      table.playKey.press = 1;
    }

    /** Stelle im Takt in Schritten. Sie liegt danach genau unter dem Tastarm. */
    function setPosition(position) {
      table.disc.group.rotation.y = (-position / rules.STEPS) * Math.PI * 2;
    }

    /* ---------- Bewegung ---------- */

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION + 0.4;
      introTime += dt;
      const { playKey, arm } = table;
      playKey.press = approach(playKey.press, 0, 13, dt);
      playKey.cap.position.y = KEY_LIFT - playKey.press * 0.26;
      arm.lamps.forEach(({ material }) => { material.emissiveIntensity = approach(material.emissiveIntensity, 0, 7, dt); });
      const isFlashing = pins.some((pin) => pin.flash > 0.01);
      if (isOpening || isFlashing) {
        pins.forEach((pin) => { pin.flash = pin.flash > 0.01 ? approach(pin.flash, 0, 6, dt) : 0; });
        placePins();
      }
      stage.render(dt, Math.max(0, 1 - introTime / 1.5) ** 3);
      const isGlowing = arm.lamps.some(({ material }) => material.emissiveIntensity > 0.01);
      return isOpening || isFlashing || isGlowing || playKey.press > 0.004 || stage.isMoving();
    }

    frame();

    return {
      frame, render, hit, setGroove, setPlaying, setPosition,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Feldes, für automatische Tests. */
      cellScreenPosition(track, step) {
        const { x, z } = parts.cellPosition(track, step);
        return stage.screenPosition(table.disc.group, new THREE.Vector3(x, 0, z));
      },
    };
  }

  Studio.createTurntable = createTurntable;
})();
