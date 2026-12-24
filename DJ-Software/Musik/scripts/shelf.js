/* Das Plattenregal in 3D: Hüllen hüpfen an ihren Platz, schauen dem laufenden Song zu und wippen im Takt. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { shelfParts: parts, approach, crateSongs: songs } = Studio;

  const INTRO = 1.4;
  const KEY_LIFT = 0.42;
  const GUEST = [7.75, -2.1, 0, 1.95, '#ee6a34', 'cap'];
  const RISE = 1.05; // so weit schaut eine laufende Platte heraus
  const SPIN = Math.PI / 2; // Drehung je Schlag
  const MESSY = 0.09; // Schräglage im Haufen
  const SETTLED = 0.004;

  /** @param {{ onCover(name), onKey(name) }} handlers */
  function createShelfDevice({ canvas, slot, isCalm, onChange, handlers }) {
    const root = new THREE.Group();
    const shelf = parts.createShelf();
    const keys = parts.createKeys();
    const scanner = parts.createScanner();
    const guest = Studio.createDanceFloor({ places: [GUEST], arrival: [0], hasSteps: false });
    const sleeves = new Map(songs.map((song, index) => [song.name, createEntry(song, index)]));
    root.add(...shelf.bodies, ...shelf.prints, scanner, guest.root, ...[...keys.values()].map((key) => key.root));
    sleeves.forEach(({ full, mini }) => root.add(full.group, mini.group));
    keys.forEach((key, name) => { key.cap.userData = { action: 'key', gesture: 'press', name }; });
    const pointer = Studio.createPointer(root, isCalm, 0.75);

    let view = null; // siehe show()
    let time = isCalm ? INTRO : 0;

    function createEntry(song, index) {
      const cover = parts.createCover(song, index);
      const full = parts.createFullSleeve(song, cover);
      const mini = parts.createSleeve(song, cover.texture, parts.TRAY.size);
      [full.card, full.art].forEach((mesh) => { mesh.userData = { action: 'cover', gesture: 'tap', name: song.name }; });
      mini.group.scale.setScalar(0.001);
      const slant = MESSY * (((index * 7) % 5) / 2 - 1);
      return { cover, full, mini, slant, tilt: slant, rise: 0, size: 0, place: null };
    }

    const stage = Studio.createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange,
        onHover() {},
        onDial() {},
        onPress({ action, name }) {
          if (action === 'key') keys.get(name).press = 1;
          handlers[action === 'key' ? 'onKey' : 'onCover'](name);
        },
      },
    });
    stage.show({
      root,
      bounds: { width: 19.6, depth: 6.6, height: 1.6, top: 3 },
      elevation: 27, azimuth: 0,
      targets: [...[...sleeves.values()].flatMap(({ full }) => [full.card, full.art]), ...[...keys.values()].map((key) => key.cap)],
      blockers: shelf.bodies,
    });

    /**
     * @param {object} next
     * @param {string[]} next.order Reihenfolge im Regal
     * @param {string | null} next.playing laufender Song
     * @param {number} next.beat Schlag im laufenden Song
     * @param {boolean} next.isTidy ob schon sortiert wurde
     * @param {(name: string) => { tempo, code } | null} next.infoOf was auf dem Zettel steht
     * @param {string[]} next.list Songs in der Liste
     * @param {number | null} next.scan Fortschritt der Analyse von 0 bis 1
     * @param {Set<string>} next.lit leuchtende Tasten
     * @param {string | null} next.target worauf der Pfeil zeigt: Taste, 'cover' oder 'guest'
     * @param {object} next.guest Laune des Gasts
     */
    function show(next) {
      view = next;
      sleeves.forEach(({ cover }, name) => cover.show(view.infoOf(name)));
      keys.forEach((key, name) => { key.isOn = view.lit.has(name); });
    }

    /* ---------- Bewegung ---------- */

    /** Wert, der seinem Ziel folgt. Meldet über `track`, ob er noch unterwegs ist. */
    let isMoving = false;
    function follow(value, target, speed, dt) {
      if (isCalm || Math.abs(target - value) < SETTLED) return target;
      isMoving = true;
      return approach(value, target, speed, dt);
    }

    function moveSleeve(entry, name, dt) {
      const { full } = entry;
      const slotIndex = view.order.indexOf(name);
      const target = parts.slotPosition(slotIndex);
      entry.place ??= { ...target };
      ['x', 'y', 'z'].forEach((axis) => { entry.place[axis] = follow(entry.place[axis], target[axis], 6, dt); });
      const distance = Math.hypot(target.x - entry.place.x, target.z - entry.place.z);
      const isPlaying = view.playing === name;
      const beat = isPlaying ? view.beat : 0;
      const hop = isPlaying && !isCalm ? Math.abs(Math.cos(beat * Math.PI)) * 0.1 : 0;
      const lift = Math.min(1.5, distance * 0.4);
      full.group.position.set(entry.place.x, entry.place.y + lift + hop, entry.place.z + lift * 0.5);
      entry.tilt = follow(entry.tilt, view.isTidy ? 0 : entry.slant, 7, dt);
      full.group.rotation.z = entry.tilt + (isPlaying && !isCalm ? Math.sin(beat * Math.PI) * 0.03 : 0);
      entry.rise = follow(entry.rise, isPlaying ? RISE : 0, 7, dt);
      full.holder.position.y = parts.SLEEVE.size / 2 + entry.rise;
      if (isPlaying) full.record.rotation.y = -beat * SPIN;
      lookAtPlaying(full, entry.place, isPlaying);
    }

    /** Alle schauen zum laufenden Song, er selbst schaut nach vorn. */
    function lookAtPlaying(full, place, isPlaying) {
      const other = view.playing && !isPlaying ? sleeves.get(view.playing).place : null;
      const turn = other ? Math.atan2(other.x - place.x, 5) * 1.1 : 0;
      const nod = other ? (place.y - other.y) * 0.3 : 0.1;
      full.eyes.forEach((eye) => eye.rotation.set(nod, turn, 0));
    }

    function moveMini(entry, name, dt) {
      const index = view.list.indexOf(name);
      entry.size = follow(entry.size, index < 0 ? 0 : 1, 9, dt);
      const { group } = entry.mini;
      group.visible = entry.size > 0.01;
      group.scale.setScalar(Math.max(entry.size, 0.001));
      if (index < 0) return;
      const { x, y, z } = parts.trayPosition(index);
      group.position.set(x, y + (1 - entry.size) * 1.5, z);
    }

    function settleKeys(dt) {
      keys.forEach((key) => {
        key.press = follow(key.press, 0, 13, dt);
        key.material.emissiveIntensity = follow(key.material.emissiveIntensity, key.isOn ? 0.6 : 0, 14, dt);
        key.glow.material.opacity = key.material.emissiveIntensity * 0.9;
        key.cap.position.y = KEY_LIFT - Math.max(key.press * 0.24, key.isOn ? 0.12 : 0);
      });
    }

    function moveScanner() {
      scanner.visible = view.scan !== null;
      if (scanner.visible) scanner.position.x = parts.SHELF.x + (view.scan - 0.5) * parts.SHELF.width;
    }

    function movePointer(dt) {
      const { target } = view;
      if (target === 'cover') return pointer.update(sleeves.get(view.order[8]).full.art, dt, { y: 0.55, z: 0.3 });
      if (target === 'guest') return pointer.update(guest.root, dt, { x: GUEST[0], y: 2.5, z: GUEST[1] });
      return pointer.update(keys.get(target)?.cap ?? null, dt);
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      if (!view) return false;
      time += dt;
      isMoving = false;
      sleeves.forEach((entry, name) => {
        moveSleeve(entry, name, dt);
        moveMini(entry, name, dt);
      });
      settleKeys(dt);
      moveScanner();
      const isPointing = movePointer(dt);
      const isDancing = guest.update(view.guest, dt);
      stage.render(dt, Math.max(0, 1 - time / INTRO) ** 3);
      return isMoving || isPointing || isDancing || time < INTRO + 0.2 || stage.isMoving();
    }

    return {
      frame: stage.measure, render, show,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition einer Hülle oder Taste, für automatische Tests. */
      positionOf: (name) => stage.screenPosition(sleeves.get(name)?.full.art ?? keys.get(name).cap),
    };
  }

  Studio.createShelfDevice = createShelfDevice;
})();
