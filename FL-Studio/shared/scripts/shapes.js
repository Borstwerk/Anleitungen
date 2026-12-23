/* Grundformen für 3D-Modelle: Quader, Kugel, Augen, Stab, Scheibe, Platte, Draht, Beschriftung und Drehpunkt. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { COLORS, roundedBox, createMaterial, createSolid, createPrint, printText, orientPrint } = Studio.kit;

  const RIGHT = new THREE.Vector3(1, 0, 0);
  const UP = new THREE.Vector3(0, 1, 0);
  const DOWN = new THREE.Vector3(0, -1, 0);
  const FRONT = new THREE.Vector3(0, 0, 1);

  /** Quader mit runden Kanten. `y` ist die Oberkante. */
  const block = (width, height, depth, surface, position, radius = 0.12) => createSolid(
    roundedBox(width, height, depth, radius, Math.min(0.04, height / 4, depth / 4)), surface, position);
  const box = (width, height, depth, surface, position) => createSolid(new THREE.BoxGeometry(width, height, depth), surface, position);
  const ball = (radius, surface, position) => createSolid(new THREE.SphereGeometry(radius, 24, 16), surface, position);

  /** Kugel, in drei Richtungen gestreckt. */
  function egg([x, y, z], surface, position) {
    const mesh = ball(1, surface, position);
    mesh.scale.set(x, y, z);
    return mesh;
  }

  /** Augen an mehreren Stellen, die alle in dieselbe Richtung schauen. */
  function createEyes(radius, positions, lookAt = [0, 0, 1]) {
    const white = createMaterial('#fff6e3', { roughness: 0.2, clearcoat: 1 });
    const black = createMaterial(COLORS.darkInk, { roughness: 0.2, clearcoat: 1 });
    return positions.map((position) => {
      const eye = new THREE.Group();
      eye.position.set(...position);
      const [x, y, z] = lookAt.map((value) => value * radius * 0.62);
      eye.add(ball(radius, white, {}), ball(radius * 0.56, black, { x, y, z }));
      return eye;
    });
  }

  const rod = (radius, length, surface, position) => createSolid(new THREE.CylinderGeometry(radius, radius, length, 24), surface, position);

  /** Runde Scheibe, die nach vorn zeigt. */
  function disc(radius, depth, surface, position) {
    const mesh = rod(radius, depth, surface, position);
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  }

  /** Umriss, der nach vorn zeigt und nach hinten Tiefe hat. `z` ist die Vorderseite. */
  function plate(shape, depth, surface, { x = 0, y = 0, z = 0 } = {}) {
    const bevel = 0.03;
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: depth - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 24,
    });
    return createSolid(geometry, surface, { x, y, z: z - depth + bevel });
  }

  const polygon = (...points) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));

  /** Gebogener Draht durch die angegebenen Punkte. */
  function wire(points, radius, surface, { isSmooth = false } = {}) {
    const vectors = points.map((point) => new THREE.Vector3(...point));
    const path = isSmooth ? new THREE.CatmullRomCurve3(vectors) : new THREE.CurvePath();
    if (!isSmooth) vectors.slice(1).forEach((point, index) => path.add(new THREE.LineCurve3(vectors[index], point)));
    return createSolid(new THREE.TubeGeometry(path, isSmooth ? points.length * 3 : (points.length - 1) * 8, radius, 12), surface);
  }

  /** Beschriftung, die nach vorn zeigt. */
  function label(width, height, text, color, { x = 0, y = 0, z = 0 }, background) {
    const print = createPrint(width, height, (pen) => {
      if (background) {
        pen.fillStyle = background;
        pen.fillRect(-width / 2, -height / 2, width, height);
      }
      pen.fillStyle = color;
      const size = height * 0.62;
      printText(pen, text, 0, size * 0.35, size, { align: 'center', maxWidth: width * 0.86, weight: 800 });
    });
    orientPrint(print, RIGHT, FRONT, DOWN);
    print.position.set(x, y, z);
    return print;
  }

  /** Mehrere Körper an einem Drehpunkt. */
  function pivot({ x, y, z }, ...meshes) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    meshes.forEach((mesh) => { mesh.position.sub(group.position); group.add(mesh); });
    return group;
  }

  Studio.shapes = { RIGHT, UP, DOWN, FRONT, block, box, ball, egg, createEyes, rod, disc, plate, polygon, wire, label, pivot };
})();
