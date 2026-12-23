/* Die Riesentastatur mit ihrem Tänzer: Er springt auf jede gedrückte Taste, dahinter wartet er auf der Rampe. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { dancerParts: parts, createStage, approach, tapTimes } = Studio;
  const { CASE, CAP, LEDGE, TONES } = parts;

  const SPEED = { key: 26, shine: 9, hat: 5, light: 6, tone: 12 };
  const TOE_OFFSET = -0.24; // Die Spitze landet oben auf der Taste, so bleibt der Aufdruck frei.
  const PITCH = { rest: 0, key: 0.52, cane: -0.16 };
  const ARC = { base: 0.8, perUnit: 0.09 };
  const REST_X = { left: -0.75, right: 0.75, cane: 1.75 };
  const HAT = { height: 3.25, follow: 0.55, lift: 1.1, shake: 0.32 };
  const HAT_DECAY = 3.4;
  const INTRO_DURATION = 1.1;
  const REST = 0.002;
  const colors = Object.fromEntries(Object.entries(TONES).map(([name, value]) => [name, new THREE.Color(value)]));

  /** @param {{ handlers: { onChange, onKey(id), onHat } }} options */
  function createDanceFloor({ canvas, slot, handlers, isCalm }) {
    let model = null;
    let system = 'macOS';
    let pose = { steps: [], useful: new Set(), tone: '' };
    let progress = 0;
    let introTime = isCalm ? Infinity : 0;
    let time = 0;
    let cheer = 0;
    let shake = 0;

    const stage = createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange: handlers.onChange,
        onHover: () => {},
        onDial: () => {},
        onPress: ({ action, id }) => (action === 'hat' ? handlers.onHat() : handlers.onKey(id)),
      },
    });

    /* ---------- Aufbau ---------- */

    function createLimb(name, { root, solids, yaw }) {
      const home = new THREE.Vector3(REST_X[name], LEDGE.top, LEDGE.z + 0.35);
      root.position.copy(home);
      return { name, root, solids, yaw, home, key: null, from: home.clone(), to: home.clone(), pitchFrom: 0, pitchTo: 0, elapsed: Infinity, wait: 0 };
    }

    function build() {
      const root = new THREE.Group();
      const body = parts.createCase();
      const lights = parts.createFootlights();
      const keys = parts.createKeys(system);
      const limbs = [createLimb('left', parts.createShoe(-1)), createLimb('right', parts.createShoe(1)), createLimb('cane', parts.createCane())];
      const hat = parts.createHat();
      hat.root.position.set(0, LEDGE.top + HAT.height, LEDGE.z);
      root.add(...body.root, ...lights.map((light) => light.root), ...keys.map(({ cap }) => cap), ...limbs.map((limb) => limb.root), hat.root);
      return { root, body, lights, keys, limbs, hat };
    }

    function rebuild() {
      model = build();
      stage.show({
        root: model.root,
        bounds: { width: CASE.width, depth: CASE.depth, height: CASE.height, top: 3.1 },
        elevation: 50, azimuth: -7,
        targets: [...model.keys.map(({ cap }) => cap), ...model.hat.targets],
        blockers: [...model.body.solids, ...model.limbs.flatMap(({ solids }) => solids)],
      });
      setPose(pose);
    }

    function frame() {
      if (!slot.getBoundingClientRect().width) return;
      if (model) stage.measure(); else rebuild();
    }

    /* ---------- Schritte ---------- */

    /** Bei doppelten Tasten zählt die erste, also die linke. */
    const keyById = (id) => model.keys.find((key) => key.id === id);

    function send(limb, id, wait) {
      const { position } = id ? keyById(id).cap : { position: limb.home };
      limb.key = id;
      limb.from.copy(limb.root.position);
      limb.to.copy(position);
      if (id) limb.to.set(position.x, CAP.down, position.z + (limb.name === 'cane' ? 0 : TOE_OFFSET));
      limb.pitchFrom = limb.root.rotation.x;
      limb.pitchTo = id ? (limb.name === 'cane' ? PITCH.cane : PITCH.key) : PITCH.rest;
      Object.assign(limb, { elapsed: isCalm ? Infinity : 0, wait: isCalm ? 0 : wait });
    }

    /** Erst die Füße, dann der Stock. Umschalttasten nimmt der linke Fuß, sonst entscheidet die Seite. */
    function freeLimb(id, isFirst) {
      const [left, right, cane] = model.limbs;
      const isLeft = isFirst && keyById(id).cap.position.x < 0;
      return (isLeft ? [left, right, cane] : [right, left, cane]).find(({ key }) => !key);
    }

    /** @param {{ steps: string[], useful: Set<string>, tone: string, isTap?: boolean }} next `isTap` lässt den letzten Schritt noch einmal auftreten */
    function setPose(next) {
      pose = next;
      if (!model) return;
      const { limbs } = model;
      const steps = next.steps.filter(keyById);
      limbs.filter(({ key }) => key && !steps.includes(key)).forEach((limb) => send(limb, null, 0));
      const standing = limbs.filter(({ key }) => key).length;
      steps.filter((id) => !limbs.some(({ key }) => key === id))
        .forEach((id, index) => { const limb = freeLimb(id, standing + index === 0); if (limb) send(limb, id, index * tapTimes.step); });
      const last = limbs.find(({ key }) => key === steps.at(-1));
      if (next.isTap && last?.elapsed >= tapTimes.flight) send(last, last.key, 0);
    }

    /* ---------- Bewegung ---------- */

    let motion = 0;
    function ease(value, target, speed, dt) {
      const eased = isCalm ? target : approach(value, target, speed, dt);
      const result = Math.abs(target - eased) < REST ? target : eased;
      motion = Math.max(motion, Math.abs(target - result));
      return result;
    }

    const hasLanded = ({ elapsed }) => elapsed >= tapTimes.flight;

    function moveLimb(limb, dt) {
      if (limb.wait > 0) {
        limb.wait -= dt;
        motion = 1;
        return;
      }
      if (!hasLanded(limb)) motion = 1;
      limb.elapsed += dt;
      const part = Math.min(1, limb.elapsed / tapTimes.flight);
      const { root, from, to } = limb;
      root.position.lerpVectors(from, to, part);
      root.position.y += Math.sin(part * Math.PI) * (ARC.base + ARC.perUnit * from.distanceTo(to));
      root.rotation.set(limb.pitchFrom + (limb.pitchTo - limb.pitchFrom) * part, limb.yaw, 0);
    }

    function moveKey(key, dt) {
      const isDown = model.limbs.some((limb) => keyById(limb.key) === key && hasLanded(limb) && limb.wait <= 0);
      key.down = ease(key.down, isDown ? 1 : 0, SPEED.key, dt);
      key.shine = ease(key.shine, pose.useful.has(key.id) ? 1 : 0, SPEED.shine, dt);
      key.cap.position.y = CAP.up + (CAP.down - CAP.up) * key.down;
      key.material.color.lerpColors(colors.dull, key.base, key.shine).lerp(colors[pose.tone] ?? colors.press, key.down);
    }

    /** Die Melone schwebt über den Füßen, lüftet sich bei Erfolg und schüttelt sich beim Irrtum. */
    function moveHat(dt) {
      const { limbs: [left, right], hat: { root } } = model;
      const goalX = ((left.to.x + right.to.x) / 2) * HAT.follow;
      const goalZ = LEDGE.z + ((left.to.z + right.to.z) / 2 - left.home.z) * HAT.follow * 0.5;
      root.position.x = ease(root.position.x, goalX, SPEED.hat, dt);
      root.position.z = ease(root.position.z, goalZ, SPEED.hat, dt);
      cheer = isCalm ? 0 : ease(cheer, 0, HAT_DECAY, dt);
      shake = isCalm ? 0 : ease(shake, 0, HAT_DECAY, dt);
      const lift = Math.sin(Math.min(1, cheer) * Math.PI);
      root.position.y = LEDGE.top + HAT.height + lift * HAT.lift;
      root.rotation.set(0.1, Math.sin(time * 38) * shake * HAT.shake, (goalX - root.position.x) * 0.12 - 0.12 - lift * 0.7);
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      const isOpening = introTime < INTRO_DURATION;
      introTime += dt;
      time += dt;
      motion = 0;
      model.limbs.forEach((limb) => moveLimb(limb, dt));
      model.keys.forEach((key) => moveKey(key, dt));
      moveHat(dt);
      model.lights.forEach((light, index) => {
        light.glow = ease(light.glow, index < Math.round(progress * model.lights.length) ? 1 : 0, SPEED.light, dt);
        light.material.emissiveIntensity = light.glow * 1.6;
      });
      stage.render(dt, Math.max(0, 1 - introTime / INTRO_DURATION) ** 3);
      return isOpening || motion > REST || stage.isMoving();
    }

    frame();

    return {
      frame, render, setPose,
      setSystem(next) {
        if (next === system) return;
        system = next;
        if (model) rebuild();
      },
      /** @param {number} value gekonnter Anteil von 0 bis 1 */
      setProgress(value) { progress = value; },
      react(tone) {
        if (tone === 'good') cheer = 1;
        if (tone === 'bad') shake = 1;
      },
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition einer Taste oder der Melone, für automatische Tests. */
      partScreenPosition: (id) => stage.screenPosition(id === 'hat' ? model.hat.targets[0] : keyById(id).cap, new THREE.Vector3(0, id === 'hat' ? 0.5 : 0, id === 'hat' ? 0 : 0.3)),
    };
  }

  Studio.createDanceFloor = createDanceFloor;
})();
