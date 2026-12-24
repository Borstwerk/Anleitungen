/* Der Pfeil, der auf das nächste Teil zeigt. Er hüpft fünf Sekunden und bleibt dann stehen. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { createMaterial, createSolid } = Studio.kit;

  const REST = 0.55; // Abstand zum Teil
  const BOB = { height: 0.4, speed: 4, time: 5 };
  const LEAN = -0.95; // nach hinten gekippt, damit man von schräg oben einen Pfeil sieht

  /**
   * @param {THREE.Object3D} root Gruppe, in der sich die gezeigten Teile bewegen
   * @param {number} lean Neigung nach hinten in Bogenmaß, kleiner bei flachem Blick
   */
  function createPointer(root, isCalm, size = 1, lean = LEAN) {
    const paint = createMaterial('#fff6e3', { roughness: 0.3, emissive: '#fff6e3', emissiveIntensity: 0.25 });
    const arrow = new THREE.Group();
    // Die Spitze liegt im Ursprung.
    arrow.add(
      createSolid(new THREE.ConeGeometry(0.42, 0.7, 32).rotateX(Math.PI), paint, { y: 0.35 }),
      createSolid(new THREE.CylinderGeometry(0.16, 0.16, 0.8, 24), paint, { y: 1.05 }),
    );
    arrow.rotation.x = lean;
    arrow.scale.setScalar(size);
    arrow.visible = false;
    root.add(arrow);

    const place = new THREE.Vector3();
    let shown = null;
    let age = 0;

    /**
     * Folgt dem Teil in jedem Bild.
     * @param {THREE.Object3D | null} target `null` nimmt den Pfeil weg
     * @returns {boolean} ob er noch hüpft
     */
    function update(target, dt, { x = 0, y = 0, z = 0 } = {}) {
      age = target === shown ? age + dt : 0;
      shown = target;
      arrow.visible = Boolean(target);
      if (!target) return false;
      root.worldToLocal(target.getWorldPosition(place));
      const isBobbing = !isCalm && age < BOB.time;
      const bob = isBobbing ? Math.abs(Math.sin(age * BOB.speed)) * BOB.height : 0;
      arrow.position.set(place.x + x, place.y + y + REST + bob, place.z + z);
      return isBobbing;
    }

    return { update };
  }

  Studio.createPointer = createPointer;
})();
