/* Aufziehbares Gebiss in 3D, der Sänger aus Aufnahme und Gesang bearbeiten. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, roundedBox, createMaterial, createSolid } = Studio.kit;
  const { block, ball, disc, pivot } = Studio.shapes;

  const GUM = '#d9423f';
  const TOOTH = '#fff6e3';
  const JAW = { upper: 0.34, lower: 0.2 }; // Bogenmaß bei ganz offenem Mund

  /** Zahnbogen von oben, vorn ist rechts. */
  function archPoint(angle, radius) {
    return { x: Math.cos(angle) * radius * 1.12 - 0.62, z: Math.sin(angle) * radius };
  }

  function createJaw(isUpper, enamel) {
    const outline = (radius) => Array.from({ length: 25 }, (_, index) => archPoint(-Math.PI / 2 + (index / 24) * Math.PI, radius));
    const shape = new THREE.Shape([
      new THREE.Vector2(-1.15, 0.94), ...outline(0.94).map(({ x, z }) => new THREE.Vector2(x, -z)), new THREE.Vector2(-1.15, -0.94),
    ]);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 4, curveSegments: 4 }).rotateX(-Math.PI / 2);
    const gum = createSolid(geometry, createMaterial(GUM, { roughness: 0.3, clearcoat: 0.8 }), { y: isUpper ? 0.36 : -0.7 });
    const count = 9;
    const teeth = Array.from({ length: count }, (_, index) => {
      const angle = -Math.PI / 2 + ((index + 0.5) / count) * Math.PI;
      const point = archPoint(angle, 0.8);
      const isFront = Math.abs(index - (count - 1) / 2) <= 1;
      const height = isFront ? 0.44 : 0.36;
      const tooth = createSolid(roundedBox(0.24, height, 0.31, 0.09, 0.05), enamel, { ...point, y: isUpper ? 0.36 : height - 0.32 });
      tooth.rotation.y = -Math.atan2(Math.sin(angle) * 1.12, Math.cos(angle));
      return tooth;
    });
    // Drehpunkt ist das Kiefergelenk ganz hinten.
    return pivot({ x: -1.6, y: 0, z: 0 }, gum, ...teeth);
  }

  /**
   * Gebiss, das nach rechts singt. Der Mund liegt bei x = 0.
   * `enamel` ist der Zahnschmelz, zum Umfärben.
   */
  function createDentures() {
    const group = new THREE.Group();
    const enamel = createMaterial(TOOTH, { roughness: 0.22, clearcoat: 1 });
    const upper = createJaw(true, enamel);
    const lower = createJaw(false, enamel);
    const tongue = ball(0.5, createMaterial('#ef8d8b', { roughness: 0.3 }), { x: -0.75, y: -0.32, z: 0 });
    tongue.scale.set(1.15, 0.42, 0.85);
    const white = createMaterial(TOOTH, { roughness: 0.2, clearcoat: 1 });
    const pupil = createMaterial(COLORS.darkInk, { roughness: 0.2, clearcoat: 1 });
    [-0.36, 0.36].forEach((z) => {
      [ball(0.3, white, { x: -0.62, y: 1.0, z }), ball(0.14, pupil, { x: -0.4, y: 1.05, z: z * 1.05 })].forEach((mesh) => {
        mesh.position.sub(upper.position);
        upper.add(mesh);
      });
    });
    const shoe = createMaterial('#ee6a34');
    const feet = [-0.48, 0.48].map((z) => block(0.95, 0.26, 0.5, shoe, { x: -0.7, y: -0.78, z }, 0.2));
    const brass = createMaterial(COLORS.play, { metalness: 0.5, roughness: 0.3 });
    const windUp = pivot({ x: -0.9, y: 0, z: 1.05 },
      disc(0.07, 0.5, brass, { x: -0.9, y: -0.36, z: 1.2 }),
      ...[-0.2, 0.2].map((y) => disc(0.2, 0.08, brass, { x: -0.9, y: -0.36 + y, z: 1.45 })));
    windUp.position.y = -0.36;
    windUp.children.forEach((mesh) => { mesh.position.y += 0.36; });
    const jaws = new THREE.Group();
    jaws.add(upper, lower, tongue);
    group.add(jaws, ...feet, windUp);
    group.position.y = 1.1;
    const touchable = [];
    group.traverse((node) => { if (node.isMesh) touchable.push(node); });

    /** @param {number} opening Öffnung des Mundes von 0 bis 1 */
    function setMouth(opening) {
      upper.rotation.z = opening * JAW.upper;
      lower.rotation.z = -opening * JAW.lower;
      jaws.position.y = opening * 0.07;
    }

    return { group, upper, windUp, enamel, touchable, setMouth, toothPoint: archPoint };
  }

  Studio.createDentures = createDentures;
})();
