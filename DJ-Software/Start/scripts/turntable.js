/* Der Plattenspieler in 3D: Platte antippen setzt die Nadel auf, Ziehen auf der Platte scratcht. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { turntableParts: parts, tonearm, recordGrooves, approach, tracks } = Studio;
  const { RECORD, CASE } = parts;

  const FULL_TURN = Math.PI * 2;
  const BEATS_PER_TURN = 4; // eine Umdrehung ist ein Takt
  const INTRO = 1.4;
  const SPIN_UP = 3.2;
  const ARM_SPEED = 5.5;
  const LIFT_SPEED = 9;
  const REST_LIFT = 0.12;
  const START_KEY = { size: 1.15, x: -5.75, z: 3.95 };
  const DANCER = { height: 1.7 + RECORD.top, size: 0.36, offset: 0.52 };
  const GLOW = { active: 0.34, hover: 0.3, beat: 0.36 };
  const DECKS = ['a', 'b'];

  /** @param {{ onGroove(index), onKey(), onHold(), onScratch(beats), onLetGo() }} handlers */
  function createTurntable({ canvas, slot, isCalm, onChange, stations, handlers }) {
    const root = new THREE.Group();
    const body = parts.createCase();
    const record = parts.createRecord(stations);
    const arm = parts.createTonearm();
    const keys = Studio.createKeyRow([['start', 'Start', START_KEY.x, '#f3bd2e']], { size: START_KEY.size, y: 0, z: START_KEY.z });
    const dancers = DECKS.map((name, index) => {
      const floor = Studio.createDanceFloor({
        places: [[index ? DANCER.offset : -DANCER.offset, 0, DANCER.height, DANCER.size, tracks[name].color, index ? 'bobble' : 'cap']], arrival: [0], hasSteps: false,
      });
      record.group.add(floor.root);
      return floor;
    });
    root.add(body, ...parts.createPrints(), record.group, arm.root, arm.rest, ...keys.roots);
    record.surface.userData = { action: 'record', gesture: 'slide' };

    let view = null; // siehe show()
    let hovered = -1;
    let hand = null; // Stelle der Hand auf der Platte
    let turn = 0; // Umdrehungen
    let speed = 0; // Umdrehungen pro Sekunde
    let angle = tonearm.REST_ANGLE;
    let lift = REST_LIFT;
    let time = isCalm ? INTRO : 0;

    /** Punkt auf der Platte, von ihrer Mitte aus. */
    function onRecord(point) {
      const local = root.worldToLocal(point.clone());
      return { x: local.x - RECORD.x, z: local.z - RECORD.z };
    }

    function grooveUnder(target) {
      if (target?.action !== 'record') return -1;
      const { x, z } = onRecord(target.point);
      return recordGrooves.grooveIndexAt(Math.hypot(x, z) / RECORD.radius, stations.length);
    }

    const stage = Studio.createStage({
      canvas, slot, isCalm,
      handlers: {
        onChange,
        onHover(target) { hovered = grooveUnder(target); },
        onPress(target) {
          if (target.action === 'key') {
            keys.push(target.name);
            handlers.onKey();
          } else if (grooveUnder(target) >= 0) handlers.onGroove(grooveUnder(target));
        },
        onDial: scratch,
        onRelease() {
          hand = null;
          handlers.onLetGo();
        },
      },
    });

    function scratch(target, _, movement) {
      if (!hand) {
        hand = onRecord(target.point);
        handlers.onHold();
      }
      const before = Math.atan2(hand.z, hand.x);
      const plane = stage.toPlane(root, movement);
      hand = { x: hand.x + plane.x, z: hand.z + plane.z };
      const change = Math.atan2(hand.z, hand.x) - before;
      const turned = Math.atan2(Math.sin(change), Math.cos(change)) / FULL_TURN; // der kürzere Weg
      turn += turned;
      handlers.onScratch(turned * BEATS_PER_TURN);
    }

    stage.show({
      root,
      bounds: { width: CASE.width, depth: CASE.depth, height: CASE.height, top: 1.1 },
      elevation: 47, azimuth: -8,
      targets: [record.surface, ...keys.caps],
      blockers: body.children,
    });

    /**
     * @param {object} next
     * @param {string} next.status Zustand aus record-session.js
     * @param {number} next.groove Rille unter der Nadel oder -1
     * @param {number} next.progress wie weit die Nadel in der Rille ist, 0 bis 1
     * @param {Record<'a' | 'b', number | null>} next.beats Schlag jedes hörbaren Songs
     * @param {number} next.turnsPerSecond Drehzahl, die der Motor halten soll
     */
    function show(next) {
      view = next;
      keys.light(new Set(view.status === 'resting' ? [] : ['start']));
    }

    /* ---------- Bewegung ---------- */

    function spin(dt) {
      speed = hand ? 0 : approach(speed, view.turnsPerSecond, SPIN_UP, dt);
      if (speed < 0.002 && !view.turnsPerSecond) speed = 0;
      turn += speed * dt;
      record.group.rotation.y = -turn * FULL_TURN;
      return speed > 0 || Boolean(hand);
    }

    /** Erst heben, dann schwenken, dann senken. */
    function moveArm(dt) {
      const { groove, status, progress } = view;
      const { outer, inner } = recordGrooves.grooveAt(Math.max(groove, 0), stations.length);
      const share = outer - (outer - inner) * (status === 'moving' || status === 'waiting' ? 0 : progress);
      const wantedAngle = groove < 0 ? tonearm.REST_ANGLE : tonearm.angleAt(share);
      const isAway = Math.abs(wantedAngle - angle) > 0.02;
      const wantedLift = isAway || status === 'waiting' ? 1 : groove < 0 ? REST_LIFT : 0;
      lift = approach(lift, wantedLift, LIFT_SPEED, dt);
      if (!isAway || lift > 0.6) angle = approach(angle, wantedAngle, ARM_SPEED, dt);
      arm.aim(angle, lift);
      return isAway || Math.abs(lift - wantedLift) > 0.004 || Math.abs(angle - wantedAngle) > 0.0004;
    }

    function lightGrooves(dt) {
      let isMoving = false;
      const beat = view.beats.a ?? view.beats.b;
      const pulse = beat === null ? 0 : (1 - (beat % 1)) ** 2;
      record.lights.forEach((light, index) => {
        const target = index === view.groove ? GLOW.active + GLOW.beat * pulse : index === hovered ? GLOW.hover : 0;
        light.material.opacity = approach(light.material.opacity, target, 16, dt);
        light.visible = light.material.opacity > 0.01;
        if (Math.abs(light.material.opacity - target) > 0.01) isMoving = true;
      });
      return isMoving;
    }

    function dance(dt) {
      return DECKS.map((name, index) => {
        const beat = view.beats[name];
        return dancers[index].update({ mood: beat === null ? 'wait' : 'dance', beat: beat ?? 0, isCheering: false, energy: 0.8 }, dt);
      }).some(Boolean);
    }

    /** Zeichnet ein Bild. Gibt zurück, ob sich danach noch etwas bewegt. */
    function render(dt) {
      if (!view) return false;
      time += dt;
      const moving = [spin(dt), moveArm(dt), lightGrooves(dt), dance(dt), keys.update(dt), time < INTRO + 0.2];
      stage.render(dt, Math.max(0, 1 - time / INTRO) ** 3);
      return moving.some(Boolean) || stage.isMoving();
    }

    return {
      frame: stage.measure, render, show,
      /** @param {boolean[]} done erledigte Stationen */
      press: record.draw,
      resetView: stage.resetView, turnBy: stage.turnBy, isHome: stage.isHome,
      /** Bildschirmposition von 'start' oder einer Rille, für automatische Tests. */
      positionOf(name) {
        if (name === 'start') return stage.screenPosition(keys.capOf('start'));
        const { middle } = recordGrooves.grooveAt(name, stations.length);
        return stage.screenPosition(root, new THREE.Vector3(RECORD.x - middle * RECORD.radius, RECORD.top, RECORD.z));
      },
    };
  }

  Studio.createTurntable = createTurntable;
})();
