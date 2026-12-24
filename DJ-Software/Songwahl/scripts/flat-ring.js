/* Die Tonart-Uhr als Zeichnung, für die flache Ansicht. */
(() => {
  'use strict';

  const { ringMap, crateSongs: songs } = window.Studio;

  const PLAIN = '#5b4152';
  const DOT = 0.62;
  const LABEL_OFFSET = 0.42; // Zahl unter dem Punkt

  const createShape = (name, attributes) => {
    const shape = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attributes).forEach(([key, value]) => shape.setAttribute(key, value));
    return shape;
  };
  const point = (angle, radius) => `${(Math.sin(angle) * radius).toFixed(3)} ${(-Math.cos(angle) * radius).toFixed(3)}`;

  function sectorPath(code) {
    const { inner, outer, innerFrom, innerTo, outerFrom, outerTo } = ringMap.sectorOf(code);
    return `M${point(outerFrom, outer)}A${outer} ${outer} 0 0 1 ${point(outerTo, outer)}L${point(innerTo, inner)}A${inner} ${inner} 0 0 0 ${point(innerFrom, inner)}Z`;
  }

  /** @param {(name: string) => void} onGuest */
  function createFlatRing(container, onGuest) {
    const svg = createShape('svg', { viewBox: '-7.6 -7.6 15.2 15.2', 'aria-hidden': 'true' });
    const tiles = new Map(ringMap.codes.map((code) => {
      const { x, z } = ringMap.placeOf(code);
      const tile = createShape('path', { d: sectorPath(code), 'stroke-width': 0.14, 'stroke-linejoin': 'round' });
      const text = createShape('text', { x, y: z + LABEL_OFFSET + 0.62, 'text-anchor': 'middle' });
      text.textContent = code;
      svg.append(tile, text);
      return [code, { tile, text }];
    }));
    const center = createShape('circle', { r: ringMap.CENTER, fill: '#f0e2c4' });
    const sign = createShape('text', { y: -0.75, 'text-anchor': 'middle', class: 'sign' });
    svg.append(center, sign);
    const dots = new Map(songs.map(({ name, title, color }) => {
      const dot = createShape('circle', { r: DOT, fill: color, stroke: '#2b1a26', 'stroke-width': 0.12 });
      dot.append(createShape('title', {}));
      dot.lastChild.textContent = title;
      dot.style.cursor = 'pointer';
      dot.addEventListener('click', () => onGuest(name));
      svg.append(dot);
      return [name, dot];
    }));
    container.append(svg);

    function placeOf(name, { a, b, chain, isArranged }) {
      if (name === a) return { x: b ? -0.95 : 0, z: 0.5 };
      if (name === b) return { x: 0.95, z: 0.5 };
      const position = chain.indexOf(name);
      if (position >= 0) return { x: (position - 2) * 1.02, z: 0.5 };
      const { x, z } = isArranged ? ringMap.placeOf(songs.find((song) => song.name === name).code) : ringMap.mixedPlaceOf(name);
      return { x, z: z - 0.35 };
    }

    /** @param {object} view wie beim 3D-Gerät */
    function show(view) {
      tiles.forEach(({ tile, text }, code) => {
        const isLit = view.taken.includes(code) || view.friends.has(code);
        tile.setAttribute('fill', view.isArranged ? ringMap.colorOf(code) : PLAIN);
        tile.setAttribute('opacity', view.friends.size && !isLit ? 0.45 : 1);
        tile.setAttribute('stroke', isLit ? '#fff6e3' : 'none');
        text.setAttribute('visibility', view.isArranged ? 'visible' : 'hidden');
      });
      dots.forEach((dot, name) => {
        const { x, z } = placeOf(name, view);
        dot.style.transform = `translate(${x}px, ${z}px)`;
      });
      sign.textContent = { match: '♥', clash: '⚡\uFE0E' }[view.sign] ?? '';
      sign.setAttribute('fill', view.sign === 'match' ? '#c23b32' : '#2b1a26');
    }

    return { show };
  }

  window.Studio.createFlatRing = createFlatRing;
})();
