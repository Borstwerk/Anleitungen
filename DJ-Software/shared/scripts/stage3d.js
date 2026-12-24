/*
 * Bühne für ein 3D-Gerät: Licht, Kamera, freie Drehung und Zeigerbedienung.
 * Was darauf steht, bestimmt das Gerät über `show(model)`.
 *
 * Bedienbare Teile tragen in `userData` eine `action`. `gesture` legt fest, wie sie reagieren:
 * 'press' sofort bei Mausdruck, 'tap' erst beim Loslassen, 'dial' durch Ziehen, 'slide' beides: antippen oder ziehen.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { degToRad } = THREE.MathUtils;

  const TAP_TOLERANCE = 8;
  // Von knapp unter senkrecht bis schräg von unten, damit auch die Unterseite zu sehen ist.
  const ELEVATION_LIMITS = { min: -58, max: 86 };
  const CURSORS = { press: 'pointer', tap: 'pointer', dial: 'ns-resize', slide: 'pointer' };
  const DISTANCE = { min: 10, max: 400 }; // weit weg, wenn die Bühne auf dem Handy viel höher ist als der Platzhalter
  const CLIP = { front: 25, behind: 120 }; // sichtbare Tiefe vor und hinter dem Gerät
  const SHADOW = 0.42; // Deckkraft am Boden

  /** Nähert einen Wert unabhängig von der Bildrate an ein Ziel an. */
  const approach = (value, target, speed, dt) => value + (target - value) * (1 - Math.exp(-speed * dt));

  /**
   * @param {HTMLElement} slot Platzhalter im Layout, in den das Gerät eingepasst wird
   * @param {boolean} isCalm lässt Schwung und Kamerabewegung weg, für reduzierte Bewegung
   * @param {{ onChange, onPress, onDial, onHover, onRelease }} handlers onRelease ist freiwillig und beendet ein Ziehen
   */
  function createStage({ canvas, slot, isCalm, handlers }) {
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(24, 1, 1, 200);
    const raycaster = new THREE.Raycaster();
    const parallax = { x: 0, y: 0, easedX: 0, easedY: 0 };
    let model = null;
    let orbit = null;
    let view = null;
    let gesture = null;

    const floor = lightScene(scene, renderer);

    /**
     * @param {object} next `root`, `bounds` { width, depth, height, top }, `elevation` und `azimuth` in Grad,
     *   `targets` (bedienbare Teile) und `blockers` (Teile, die Klicks verdecken)
     */
    function show(next) {
      if (model) discard(model.root);
      model = next;
      scene.add(model.root);
      orbit = Studio.createOrbit({
        tilt: {
          min: degToRad(ELEVATION_LIMITS.min - model.elevation),
          max: degToRad(ELEVATION_LIMITS.max - model.elevation),
        },
        hasMomentum: !isCalm,
      });
      measure();
    }

    function discard(root) {
      scene.remove(root);
      root.traverse((node) => {
        node.geometry?.dispose();
        node.material?.map?.dispose();
        node.material?.dispose();
      });
    }

    /* ---------- Kamera ---------- */

    /** Liest die Größe von Bühne und Platzhalter. Nach jeder Layoutänderung aufrufen. */
    function measure() {
      const stage = canvas.getBoundingClientRect();
      const target = slot.getBoundingClientRect();
      if (!stage.width || !target.width) return;
      view = {
        width: stage.width, height: stage.height,
        slotWidth: target.width, slotHeight: target.height,
        centerX: target.left - stage.left + target.width / 2,
        centerY: target.top - stage.top + target.height / 2,
      };
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(stage.width, stage.height, false);
      camera.aspect = stage.width / stage.height;
    }

    function aim(distance, tilt, turn) {
      const elevation = degToRad(model.elevation) + tilt;
      const azimuth = degToRad(model.azimuth) + turn;
      camera.position.setFromSphericalCoords(distance, Math.PI / 2 - elevation, azimuth);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
    }

    /** Rückt die Kamera so weit weg, dass das Gerät aus dem aktuellen Winkel genau in den Platzhalter passt. */
    function fitToSlot(tilt, turn) {
      camera.clearViewOffset();
      let near = DISTANCE.min;
      let far = DISTANCE.max;
      for (let i = 0; i < 20; i++) {
        const distance = (near + far) / 2;
        aim(distance, tilt, turn);
        const box = projectBounds();
        const isTooBig = box.right - box.left > view.slotWidth || box.bottom - box.top > view.slotHeight;
        if (isTooBig) near = distance; else far = distance;
      }
      aim(far, tilt, turn);
      const box = projectBounds();
      const shiftX = view.centerX - (box.left + box.right) / 2;
      const shiftY = view.centerY - (box.top + box.bottom) / 2;
      camera.setViewOffset(view.width, view.height, -shiftX, -shiftY, view.width, view.height);
      return far;
    }

    const corner = new THREE.Vector3();

    function projectBounds() {
      const { width, depth, height, top } = model.bounds;
      const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
      for (const x of [-width / 2, width / 2]) {
        for (const y of [-height, top]) {
          for (const z of [-depth / 2, depth / 2]) {
            corner.set(x, y, z).project(camera);
            const screenX = ((corner.x + 1) / 2) * view.width;
            const screenY = ((1 - corner.y) / 2) * view.height;
            box.left = Math.min(box.left, screenX);
            box.right = Math.max(box.right, screenX);
            box.top = Math.min(box.top, screenY);
            box.bottom = Math.max(box.bottom, screenY);
          }
        }
      }
      return box;
    }

    /** Zeichnet ein Bild. `opening` läuft beim Auftritt von 1 nach 0. */
    function render(dt, opening = 0) {
      if (!view) return;
      orbit.update(dt);
      parallax.easedX = approach(parallax.easedX, parallax.x, 5, dt);
      parallax.easedY = approach(parallax.easedY, parallax.y, 5, dt);
      const { tilt, turn } = orbit.angle;
      const distance = fitToSlot(tilt, turn);
      aim(distance * (1 + opening * 0.12), tilt + parallax.easedY * 0.05 + opening * 0.4, turn + parallax.easedX * 0.07);
      // Eng um das Gerät, sonst flimmern Aufdrucke aus großer Entfernung.
      camera.near = Math.max(1, distance - CLIP.front);
      camera.far = distance + CLIP.behind;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    }

    function isMoving() {
      const isSettling = Math.abs(parallax.x - parallax.easedX) + Math.abs(parallax.y - parallax.easedY) > 0.002;
      return orbit.isMoving() || isSettling;
    }

    /* ---------- Zeiger ---------- */

    function pick(event) {
      const stage = canvas.getBoundingClientRect();
      const position = new THREE.Vector2(
        ((event.clientX - stage.left) / stage.width) * 2 - 1,
        1 - ((event.clientY - stage.top) / stage.height) * 2,
      );
      raycaster.setFromCamera(position, camera);
      const [match] = raycaster.intersectObjects([...model.targets, ...model.blockers], false);
      return match?.object.userData.action ? { ...match.object.userData, point: match.point, instanceId: match.instanceId } : null;
    }

    canvas.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      const target = pick(event);
      if (event.pointerType === 'mouse' && target?.gesture === 'press') {
        handlers.onPress(target);
        return;
      }
      gesture = { kind: 'turn', x: event.clientX, y: event.clientY };
      if (target?.gesture === 'dial') Object.assign(gesture, { kind: 'dial', target });
      // Bei Touch erst beim Loslassen auslösen, damit Scrollen und Drehen nichts verstellen.
      else if (target) Object.assign(gesture, { kind: 'tap', target });
      else orbit.grab();
      canvas.setPointerCapture(event.pointerId);
      updateCursor(target);
    });

    canvas.addEventListener('pointermove', (event) => {
      if (gesture) continueGesture(event);
      else if (event.pointerType === 'mouse') hover(event);
    });

    function continueGesture(event) {
      const deltaX = event.clientX - gesture.x;
      const deltaY = event.clientY - gesture.y;
      if (gesture.kind === 'tap') {
        if (Math.hypot(deltaX, deltaY) < TAP_TOLERANCE) return;
        gesture.kind = gesture.target.gesture === 'slide' ? 'dial' : 'turn';
        handlers.onHover(null);
        if (gesture.kind === 'turn') orbit.grab();
        updateCursor(null);
      }
      if (gesture.kind === 'dial') handlers.onDial(gesture.target, deltaX - deltaY, { deltaX, deltaY });
      else orbit.drag(deltaX, deltaY);
      Object.assign(gesture, { x: event.clientX, y: event.clientY });
      handlers.onChange();
    }

    function hover(event) {
      if (!isCalm) {
        const stage = canvas.getBoundingClientRect();
        parallax.x = ((event.clientX - stage.left) / stage.width) * 2 - 1;
        parallax.y = ((event.clientY - stage.top) / stage.height) * 2 - 1;
      }
      const target = pick(event);
      handlers.onHover(target);
      updateCursor(target);
      handlers.onChange();
    }

    function updateCursor(target) {
      canvas.style.cursor = gesture?.kind === 'turn' ? 'grabbing' : (CURSORS[target?.gesture] ?? 'grab');
    }

    function endGesture(isCancelled) {
      if (!gesture) return;
      const { kind, target } = gesture;
      gesture = null;
      if (kind === 'tap' && !isCancelled) handlers.onPress(target);
      if (kind === 'dial') handlers.onRelease?.(target);
      if (kind === 'turn') orbit.release();
      updateCursor(null);
      handlers.onChange();
    }

    canvas.addEventListener('pointerup', () => endGesture(false));
    canvas.addEventListener('pointercancel', () => endGesture(true));
    canvas.addEventListener('dblclick', (event) => { if (!pick(event)) resetView(); });
    canvas.addEventListener('pointerleave', () => {
      handlers.onHover(null);
      Object.assign(parallax, { x: 0, y: 0 });
      handlers.onChange();
    });

    function resetView() {
      orbit.reset();
      handlers.onChange();
    }

    /** Position eines Punktes auf dem Bildschirm. */
    function screenPosition(object, localPoint = new THREE.Vector3()) {
      const point = object.localToWorld(localPoint.clone()).project(camera);
      const stage = canvas.getBoundingClientRect();
      return { x: stage.left + ((point.x + 1) / 2) * stage.width, y: stage.top + ((1 - point.y) / 2) * stage.height };
    }

    /** Rechnet eine Zeigerbewegung in eine Bewegung auf dem Boden von `object` um, aus jedem Blickwinkel. */
    function toPlane(object, { deltaX, deltaY }) {
      const [origin, right, front] = [[0, 0], [1, 0], [0, 1]].map(([x, z]) => screenPosition(object, new THREE.Vector3(x, 0, z)));
      const [a, b, c, d] = [right.x - origin.x, front.x - origin.x, right.y - origin.y, front.y - origin.y];
      const determinant = a * d - b * c;
      if (Math.abs(determinant) < 1) return { x: 0, z: 0 }; // Boden genau von der Kante gesehen
      return { x: (deltaX * d - deltaY * b) / determinant, z: (deltaY * a - deltaX * c) / determinant };
    }

    return {
      show, measure, render, isMoving, resetView, screenPosition, toPlane,
      turnBy(degrees) { orbit.nudge(degToRad(degrees)); handlers.onChange(); },
      isHome: () => orbit.isHome(),
      /** Blendet den Schatten am Boden aus, wenn das Gerät abhebt. 1 ist normal. */
      setGround(strength) { floor.material.opacity = SHADOW * strength; },
    };
  }

  /** Fotostudio: ein hartes Hauptlicht, weiche Spiegelungen und ein Boden, der nur Schatten zeigt. */
  function lightScene(scene, renderer) {
    const sun = new THREE.DirectionalLight('#fff3dc', 2.9);
    sun.position.set(-11, 17, -5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 50 });

    // Nur für die Unterseite. Ohne dieses Licht wäre sie beim Umdrehen fast schwarz.
    const bounce = new THREE.DirectionalLight('#ffe2b0', 2.4);
    bounce.position.set(5, -16, 3);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ color: '#4a1f14', opacity: SHADOW }),
    );
    floor.position.y = -1.7;
    floor.receiveShadow = true;
    scene.add(sun, bounce, floor);

    const generator = new THREE.PMREMGenerator(renderer);
    scene.environment = generator.fromScene(createReflections(), 0.04).texture;
    scene.environmentIntensity = 0.75;
    generator.dispose();
    return floor;
  }

  /** Raum mit zwei Leuchtflächen, der nur in den Spiegelungen zu sehen ist. */
  function createReflections() {
    const room = new THREE.Scene();
    room.background = new THREE.Color('#8d7a62');
    const addSoftbox = (x, y, z, width, height, brightness) => {
      const box = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(brightness, brightness, brightness * 0.94), side: THREE.DoubleSide }),
      );
      box.position.set(x, y, z);
      box.lookAt(0, 0, 0);
      room.add(box);
    };
    addSoftbox(-5, 8, -7, 9, 5, 7);
    addSoftbox(8, 6, 3, 4, 8, 3);
    return room;
  }

  function isSupported() {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  }

  Object.assign(Studio, { createStage, approach, isStageSupported: isSupported });
})();
