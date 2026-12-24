/* Die Tonart-Uhr in 3D: Songs gehen auf ihre Felder, in die Mitte oder in die Polonaise und zeigen, ob sie sich mögen. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { ringParts: parts, ringMap, approach, crateSongs: songs } = Studio;

  const INTRO = 1.4;
  const SETTLED = 0.004;
  const WALK_SPEED = 3.6;
  const HOP = { height: 0.32, length: 1.1 }; // Hüpfer beim Gehen
  const PAIR = 1.12; // Abstand eines Tänzers von der Mitte
  const STEP_BACK = { A: 0.6, B: -0.05 }; // Innen stehen sie weiter hinten, damit die vorderen kein Schild verdecken
  const CHAIN = { radius: 1.72, spacing: 1.02, turnPerBeat: Math.PI / 16, scale: 0.86 };
  const FADE_OTHERS = 0.45; // so weit treten Felder zurück, die nicht passen
  const TINT_DELAY = 0.045; // Sekunden von Feld zu Feld, wenn die Uhr Farbe bekommt
  const GLOW = { friend: 0.5, taken: 0.85 };
  const codeOf = new Map(songs.map(({ name, code }) => [name, code]));
  const singerOf = new Map(songs.map(({ name, code }) => [code, name])); // jede Tonart kommt höchstens einmal vor

  /** @param {{ onGuest(name) }} handlers */
  function createRingDevice({ canvas, slot, isCalm, onChange, handlers }) {
    const root = new THREE.Group();
    const base = parts.createBase();
    const tiles = ringMap.codes.map(parts.createTile);
    const guests = new Map(songs.map((song, index) => [song.name, { ...parts.createSongGuest(song, index), place: null, scale: parts.GUEST.size }]));
    const marks = { match: parts.createHeart(), clash: parts.createBolt() };
    root.add(...base, ...tiles.flatMap(({ tile, print }) => [tile, print]), ...[...guests.values()].map(({ floor }) => floor.root), ...Object.values(marks));
    const markSize = { match: 0, clash: 0 };
    const pointer = Studio.createPointer(root, isCalm, 0.8);

    let view = null; // siehe show()
    let hovered = null;
    let time = isCalm ? INTRO : 0;
    let arrangedAt = -Infinity;

    const stage = Studio.createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange,
        onDial() {},
        onHover(target) { hovered = target?.name ?? null; },
        onPress: ({ name }) => handlers.onGuest(name),
      },
    });
    stage.show({
      root,
      bounds: { width: 15.6, depth: 14.6, height: 1.7, top: 0.6 },
      elevation: 40, azimuth: 0,
      targets: [...guests.values()].map(({ body }) => body),
      blockers: [],
    });

    /**
     * @param {object} next
     * @param {boolean} next.isArranged ob alle auf ihrem Feld stehen
     * @param {boolean} next.hasTempo ob die Schilder das Tempo zeigen
     * @param {string | null} next.a, next.b wer in der Mitte steht
     * @param {string[]} next.chain wer in der Polonaise läuft
     * @param {Set<string>} next.friends leuchtende Felder
     * @param {string[]} next.taken Felder der Songs in der Mitte, beim zweiten samt Verschiebung
     * @param {'match' | 'clash' | null} next.sign Zeichen über dem Paar
     * @param {(name: string) => object} next.moodOf Laune eines Gastes, wie `createDanceFloor().update` sie erwartet
     * @param {number} next.beat
     * @param {string | null} next.target Gast, auf den der Pfeil zeigt
     */
    function show(next) {
      if (view && next.isArranged && !view.isArranged) arrangedAt = time;
      view = next;
      const wanted = view.isArranged ? (view.hasTempo ? 'tempo' : 'code') : 'title';
      guests.forEach(({ signs }) => Object.entries(signs).forEach(([name, sign]) => { sign.visible = name === wanted; }));
    }

    /* ---------- Bewegung ---------- */

    let isMoving = false;
    /** Wert, der seinem Ziel folgt. Meldet über `isMoving`, ob er noch unterwegs ist. */
    function follow(value, target, speed, dt) {
      if (isCalm || Math.abs(target - value) < SETTLED) return target;
      isMoving = true;
      return approach(value, target, speed, dt);
    }

    /** Wo ein Gast gerade hingehört. */
    function goalOf(name) {
      const size = parts.GUEST.size;
      if (name === view.a) return { x: view.b ? -PAIR : 0, z: 0, size, isCenter: true };
      if (name === view.b) return { x: PAIR, z: 0, size, isCenter: true };
      const position = view.chain.indexOf(name);
      if (position >= 0) {
        const angle = (isCalm ? 0 : view.beat * CHAIN.turnPerBeat) - position * CHAIN.spacing;
        return { x: Math.sin(angle) * CHAIN.radius, z: Math.cos(angle) * CHAIN.radius, size: size * CHAIN.scale, isCenter: true };
      }
      const home = view.isArranged ? ringMap.placeOf(codeOf.get(name)) : ringMap.mixedPlaceOf(name);
      const isInner = Math.hypot(home.x, home.z) < ringMap.RINGS.A.outer;
      return { x: home.x, z: home.z - STEP_BACK[isInner ? 'A' : 'B'], size, isCenter: false };
    }

    function moveGuest(guest, name, dt) {
      const goal = goalOf(name);
      guest.place ??= { x: goal.x, z: goal.z };
      ['x', 'z'].forEach((axis) => { guest.place[axis] = follow(guest.place[axis], goal[axis], WALK_SPEED, dt); });
      guest.scale = follow(guest.scale, goal.size, 6, dt);
      const { x, z } = guest.place;
      const left = Math.hypot(goal.x - x, goal.z - z);
      const hop = isCalm ? 0 : Math.abs(Math.sin((left / HOP.length) * Math.PI)) * HOP.height * Math.min(1, left * 2);
      if (guest.floor.update(view.moodOf(name), dt)) isMoving = true;
      const isOnStage = Math.hypot(x, z) < ringMap.CENTER;
      guest.height = follow(guest.height ?? 0, isOnStage ? parts.STAGE : 0, 12, dt);
      const lift = name === hovered && !goal.isCenter ? 0.12 : 0;
      guest.figure.position.set(x, parts.TOP + guest.height + hop + lift, z);
      guest.figure.scale.setScalar(guest.scale);
    }

    const isTaken = (code) => {
      const name = singerOf.get(code);
      return Boolean(name) && ![view.a, view.b, ...view.chain].includes(name);
    };

    function lightTiles(dt) {
      tiles.forEach((entry, index) => {
        const { code, material, print, color, plain } = entry;
        const isReached = isCalm || time - arrangedAt > (index % ringMap.codes.length) * TINT_DELAY;
        if (!isReached) isMoving = true;
        entry.tint = follow(entry.tint, view.isArranged && isReached ? 1 : 0, 6, dt);
        const wanted = view.taken.includes(code) ? GLOW.taken : (view.friends.has(code) ? GLOW.friend : 0);
        const pulse = wanted && !isCalm ? 0.12 * Math.cos(view.beat * Math.PI * 2) : 0;
        entry.glow = follow(entry.glow, wanted, 9, dt);
        material.color.lerpColors(plain, color, entry.tint);
        material.emissive.copy(color);
        material.emissiveIntensity = Math.max(0, entry.glow + (entry.glow > 0.2 ? pulse : 0));
        // Leuchten welche, treten die übrigen zurück.
        if (view.friends.size && !wanted) material.color.lerp(plain, FADE_OTHERS * entry.tint);
        // Wo jemand steht, nennt schon das Schild die Tonart.
        entry.ink = follow(entry.ink, view.isArranged && isReached && !isTaken(code) ? 1 : 0, 6, dt);
        print.material.opacity = entry.ink;
        entry.tile.position.y = entry.rest + entry.glow * 0.12;
        print.position.y = parts.TOP + 0.006 + entry.glow * 0.12;
      });
    }
    tiles.forEach((entry) => { entry.rest = entry.tile.position.y; });

    function moveMarks(dt) {
      Object.entries(marks).forEach(([name, mark]) => {
        markSize[name] = follow(markSize[name], view.sign === name ? 1 : 0, 11, dt);
        mark.visible = markSize[name] > 0.02;
        const beat = isCalm ? 0 : Math.abs(Math.cos(view.beat * Math.PI));
        mark.scale.setScalar(markSize[name] * (name === 'match' ? 0.92 + beat * 0.16 : 1));
        mark.position.set(0, parts.TOP + parts.STAGE + 2.75, 0.2);
        mark.rotation.set(-0.45, 0, name === 'clash' && !isCalm ? Math.sin(view.beat * Math.PI * 4) * 0.12 : 0);
      });
    }

    function movePointer(dt) {
      const guest = guests.get(view.target);
      return pointer.update(guest?.body ?? null, dt, { y: 0.55 });
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      if (!view) return false;
      time += dt;
      isMoving = false;
      guests.forEach((guest, name) => moveGuest(guest, name, dt));
      lightTiles(dt);
      moveMarks(dt);
      const isPointing = movePointer(dt);
      stage.render(dt, Math.max(0, 1 - time / INTRO) ** 3);
      return isMoving || isPointing || time < INTRO + 0.2 || stage.isMoving();
    }

    return {
      frame: stage.measure, render, show,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition eines Gastes, für automatische Tests. */
      positionOf: (name) => stage.screenPosition(guests.get(name).body),
    };
  }

  Studio.createRingDevice = createRingDevice;
})();
