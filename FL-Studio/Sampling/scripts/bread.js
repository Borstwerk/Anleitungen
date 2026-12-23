/* Brot in 3D: ein Laib, dessen Umriss die Wellenform ist, und flache Scheiben mit Nummer für das Brett. */
(() => {
  'use strict';

  const { THREE, Studio } = window;
  const { kit, waveform } = Studio;
  const { COLORS, createMaterial, createSolid, createPrint, printText } = kit;

  const CRUMB = '#f8e3b4';
  const COLUMNS = 128; // Messpunkte für den ganzen Laib
  const SIZE = { height: [0.72, 1.15], depth: [0.74, 0.3] }; // Grundmaß und Zuwachs beim lautesten Ton
  const SMOOTHING = 2; // Messpunkte zu jeder Seite
  const CRUST_WIDTH = 0.1;

  /** Querschnitt eines Kastenbrots, von vorn unten über die Kuppel nach hinten unten: [Tiefe, Höhe]. */
  const HALF = [[0.8, 0], [0.86, 0.06], [0.88, 0.45], [0.98, 0.56], [1, 0.7], [0.92, 0.84], [0.74, 0.94], [0.45, 0.99]];
  const PROFILE = [...HALF, [0, 1], ...HALF.map(([depth, height]) => [-depth, height]).reverse()];

  /** Misst den Umriss. Geglättet, damit es ein Brot bleibt und keine Säge wird. */
  function measureOutline(samples) {
    const peaks = waveform.measureColumns(samples, COLUMNS);
    const loudest = Math.max(...peaks, 0.01);
    return peaks.map((peak, index) => {
      const around = peaks.slice(Math.max(index - SMOOTHING, 0), index + SMOOTHING + 1);
      const average = around.reduce((sum, value) => sum + value, peak) / (around.length + 1);
      return Math.min(average / loudest, 1) ** 0.6;
    });
  }

  function heightAt(outline, share) {
    const place = Math.min(Math.max(share * COLUMNS - 0.5, 0), COLUMNS - 1);
    const left = Math.floor(place);
    return outline[left] + (outline[Math.min(left + 1, COLUMNS - 1)] - outline[left]) * (place - left);
  }

  /**
   * Eine Scheibe des Laibs von `from` bis `to` (Anteile am Ganzen). Sie beginnt bei x = 0.
   * @param {number} width Breite der Scheibe
   */
  function createLoafSlice(outline, { from, to }, width, crustColor) {
    const positions = [];
    const colors = [];
    const faces = [];
    const crust = new THREE.Color(crustColor);
    const base = crust.clone().multiplyScalar(0.72);
    const crumb = new THREE.Color(CRUMB);

    function addPoint(x, [depth, height], share, scale, color) {
      const tall = SIZE.height[0] + SIZE.height[1] * share;
      const deep = SIZE.depth[0] + SIZE.depth[1] * share;
      const middle = 0.45;
      positions.push(x, (middle + (height - middle) * scale) * tall, depth * scale * deep);
      colors.push(color.r, color.g, color.b);
      return positions.length / 3 - 1;
    }

    const count = Math.max(Math.round((to - from) * COLUMNS), 3);
    const rings = Array.from({ length: count + 1 }, (_, index) => {
      const share = heightAt(outline, from + (index / count) * (to - from));
      return PROFILE.map((point) => addPoint((index / count) * width, point, share, 1, base.clone().lerp(crust, Math.min(point[1] * 1.4, 1))));
    });
    const last = PROFILE.length;
    rings.slice(1).forEach((ring, index) => {
      const previous = rings[index];
      for (let i = 0; i < last; i++) {
        const next = (i + 1) % last;
        faces.push(previous[i], ring[i], ring[next], previous[i], ring[next], previous[next]);
      }
    });

    /** Schnittfläche mit eigenen Punkten, damit die Kante scharf bleibt. */
    function addCut(x, at, isLeft) {
      const share = heightAt(outline, at);
      const outer = PROFILE.map((point) => addPoint(x, point, share, 1, crust));
      const inner = PROFILE.map((point) => addPoint(x, point, share, 1 - CRUST_WIDTH, crust));
      const soft = PROFILE.map((point) => addPoint(x, point, share, 1 - CRUST_WIDTH, crumb));
      const center = addPoint(x, [0, 0.45], share, 1, crumb);
      const add = (a, b, c) => faces.push(...(isLeft ? [a, b, c] : [a, c, b]));
      for (let i = 0; i < last; i++) {
        const next = (i + 1) % last;
        add(outer[i], outer[next], inner[next]);
        add(outer[i], inner[next], inner[i]);
        add(soft[i], soft[next], center);
      }
    }
    addCut(0, from, true);
    addCut(width, to, false);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    return createSolid(geometry, createMaterial('#ffffff', { vertexColors: true, roughness: 0.72, clearcoat: 0.12, emissive: '#ffb52e', emissiveIntensity: 0 }), {});
  }

  /** Umriss einer Toastscheibe von oben, `size` breit. */
  function toastShape(size) {
    const unit = size / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-0.8 * unit, -unit);
    shape.lineTo(0.8 * unit, -unit);
    shape.quadraticCurveTo(0.9 * unit, -unit, 0.9 * unit, -0.88 * unit);
    shape.lineTo(0.86 * unit, 0.2 * unit);
    shape.bezierCurveTo(1.12 * unit, 0.3 * unit, 1.08 * unit, unit, 0.5 * unit, unit);
    shape.lineTo(-0.5 * unit, unit);
    shape.bezierCurveTo(-1.08 * unit, unit, -1.12 * unit, 0.3 * unit, -0.86 * unit, 0.2 * unit);
    shape.lineTo(-0.9 * unit, -0.88 * unit);
    shape.quadraticCurveTo(-0.9 * unit, -unit, -0.8 * unit, -unit);
    return shape;
  }

  /** Liegende Scheibe mit der Oberseite bei y = 1. Gestreckt wird sie über `scale.y`. */
  function createToast(size, crustColor) {
    const bevel = 0.05;
    const geometry = new THREE.ExtrudeGeometry(toastShape(size), { depth: 1 - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 8 });
    geometry.translate(0, 0, bevel).rotateX(-Math.PI / 2);
    return createSolid(geometry, createMaterial(crustColor, { roughness: 0.7, clearcoat: 0.12, emissive: '#ffb52e', emissiveIntensity: 0 }), {});
  }

  /** Krume mit Nummer, als Aufdruck für die Oberseite. Alle Scheiben mit derselben Nummer teilen ihn sich. */
  const createToastTop = (size, number) => createPrint(size, size, (pen) => {
    pen.fillStyle = CRUMB;
    const points = toastShape(size * 0.84).getPoints(8);
    pen.beginPath();
    points.forEach(({ x, y }) => pen.lineTo(x, -y));
    pen.fill();
    pen.fillStyle = COLORS.darkInk;
    printText(pen, String(number), 0, size * 0.24, size * 0.58, { weight: 850, align: 'center', maxWidth: size * 0.7 });
  });

  Studio.bread = { measureOutline, heightAt, createLoafSlice, createToast, createToastTop };
})();
