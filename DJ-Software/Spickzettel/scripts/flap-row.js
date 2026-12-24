/*
 * Eine Zeile der Fallblatttafel. Zwei feste Hälften und ein Blatt, das dazwischen umklappt:
 * Vorn trägt es die alte obere Hälfte, hinten die neue untere.
 */
(() => {
  'use strict';

  const { THREE, Studio } = window;

  const TURN = 0.085; // Sekunden je Blatt
  const LAST_TURN = 0.17; // das letzte fällt gemächlicher
  const GAP = 0.004;
  const LIFT = 0.02; // Abstand des beweglichen Blatts von den festen Hälften
  const GLOW = 0.5; // Die Vorderseite liegt im Schatten der Sonne.

  /** Obere oder untere Hälfte eines Drucks. */
  function createHalf(width, height, isTop) {
    const geometry = new THREE.PlaneGeometry(width, height / 2 - GAP);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) / 2 + (isTop ? 0.5 : 0));
    const surface = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: GLOW, roughness: 0.6 });
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.receiveShadow = true;
    return mesh;
  }

  function setPrint({ material }, texture) {
    if (material.map === texture) return;
    if (!material.map) material.needsUpdate = true;
    material.map = texture;
    material.emissiveMap = texture;
  }

  /** @param {{ width: number, height: number, print: (text: string) => THREE.Texture, onClack: () => void }} options */
  function createFlapRow({ width, height, print, onClack }) {
    const root = new THREE.Group();
    const [top, bottom, front, back] = [true, false, true, false].map((isTop) => createHalf(width, height, isTop));
    const quarter = height / 4 + GAP / 2;
    top.position.y = quarter;
    bottom.position.y = -quarter;
    front.position.set(0, quarter, 0.002);
    back.position.set(0, quarter, -0.002);
    back.rotation.x = Math.PI;
    const flap = new THREE.Group();
    flap.position.z = LIFT;
    flap.add(front, back);
    flap.visible = false;
    root.add(top, bottom, flap);

    let current = '';
    let waiting = []; // Texte, die noch kommen
    let delay = 0;
    let progress = 0;

    function rest(text) {
      current = text;
      [top, bottom].forEach((half) => setPrint(half, print(text)));
      flap.visible = false;
      flap.rotation.x = 0;
      progress = 0;
    }

    function lift() {
      const next = print(waiting[0]);
      const old = print(current);
      setPrint(top, next);
      setPrint(back, next);
      setPrint(front, old);
      setPrint(bottom, old);
      flap.visible = true;
    }

    return {
      root,
      get isMoving() { return waiting.length > 0; },
      /** Zeigt den Text sofort, ohne zu klappen. */
      set(text) { waiting = []; rest(text); },
      /** @param {string[]} texts was nacheinander kommt, das letzte bleibt stehen */
      flipTo(texts, wait) {
        if (flap.visible) rest(waiting[0]);
        waiting = [...texts];
        delay = wait;
      },
      update(dt) {
        if (!waiting.length) return;
        delay -= dt;
        if (delay > 0) return;
        if (!flap.visible) lift();
        progress += dt / (waiting.length === 1 ? LAST_TURN : TURN);
        if (progress < 1) { flap.rotation.x = Math.PI * progress ** 1.7; return; }
        rest(waiting.shift());
        onClack();
      },
    };
  }

  Studio.createFlapRow = createFlapRow;
})();
