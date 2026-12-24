/* Der Steckturm als Zeichnung, für die flache Ansicht und die Handgriffe weiter unten auf der Seite. */
(() => {
  'use strict';

  const { towerMap, stemParts } = window.Studio;

  const INK = '#2b1a26';
  const BONE = '#fff6e3';
  const SOCKET = 0.26;
  const BACK_ROW = 1.35; // in der Zeichnung steht die hintere Reihe etwas höher als in 3D

  const createShape = (name, attributes, ...children) => {
    const shape = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attributes).forEach(([key, value]) => shape.setAttribute(key, value));
    shape.append(...children);
    return shape;
  };
  const rect = (x, y, width, height, rx, fill) => createShape('rect', { x, y, width, height, rx, fill });
  const oval = (cx, cy, rx, ry, fill) => createShape('ellipse', { cx, cy, rx, ry, fill });
  const line = (d, stroke, width) => createShape('path', { d, stroke, 'stroke-width': width, fill: 'none', 'stroke-linejoin': 'round' });

  /** Jedes Teil steht auf y = 0 und wächst nach oben. */
  const DRAWINGS = {
    drums: (color) => [
      rect(-1, -1.05, 2, 0.95, 0.1, color), line('M-1 -.25L-.67 -.85L-.33 -.25L0 -.85L.33 -.25L.67 -.85L1 -.25', BONE, 0.06),
      rect(-1.06, -1.12, 2.12, 0.18, 0.09, BONE), rect(-1.06, -0.26, 2.12, 0.18, 0.09, BONE), oval(-0.45, -0.08, 0.32, 0.12, INK), oval(0.45, -0.08, 0.32, 0.12, INK),
    ],
    bass: (color) => [rect(-1.15, -0.92, 2.3, 0.92, 0.42, color), rect(-1.15, -0.92, 2.3, 0.92, 0.42, 'rgb(43 26 38 / 30%)'), oval(0, -0.46, 0.4, 0.4, BONE), oval(0, -0.46, 0.31, 0.31, '#5b4152'), oval(0, -0.46, 0.13, 0.13, INK)],
    music: (color) => [
      line('M-.9 -.75L-1.35 -.3M.9 -.75L1.35 -.3', color, 0.22), rect(-1, -1.02, 2, 1.02, 0.36, color), rect(-0.8, -0.82, 1.6, 0.6, 0.05, BONE),
      line('M-.6 -.82V-.22M-.4 -.82V-.22M-.2 -.82V-.22M0 -.82V-.22M.2 -.82V-.22M.4 -.82V-.22M.6 -.82V-.22', INK, 0.025),
      line('M-.6 -.82V-.48M-.4 -.82V-.48M0 -.82V-.48M.2 -.82V-.48M.4 -.82V-.48', INK, 0.11),
    ],
    vocals: (color, side) => [
      oval(0, -0.74, 0.95, 0.76, color),
      ...(side === 'a' ? [line('M-.9 -1.05A.9 .55 0 0 1 .9 -1.05Z', INK, 0.02), rect(-0.2, -1.12, 1.45, 0.13, 0.06, INK)] : [oval(0, -1.62, 0.18, 0.18, BONE), line('M-.86 -1.02A.86 .6 0 0 1 .86 -1.02Z', INK, 0.02)]),
      createShape('g', { class: 'awake' }, oval(-0.3, -0.76, 0.16, 0.16, BONE), oval(0.3, -0.76, 0.16, 0.16, BONE), oval(-0.3, -0.76, 0.08, 0.08, INK), oval(0.3, -0.76, 0.08, 0.08, INK), createShape('ellipse', { class: 'mouth', cx: 0, cy: -0.36, rx: 0.2, ry: 0.16, fill: '#5a1420' })),
      createShape('g', { class: 'asleep' }, line('M-.45 -.74Q-.3 -.62 -.15 -.74M.15 -.74Q.3 -.62 .45 -.74M-.12 -.36H.12', INK, 0.06)),
    ],
  };

  /** @param {(id: string) => void} [onPart] ohne Angabe ist die Zeichnung nur zum Ansehen */
  function createFlatTower(container, onPart) {
    const svg = createShape('svg', { viewBox: '-7.5 -5.35 15 6.05', 'aria-hidden': 'true' });
    svg.append(
      ...[-4.65, 4.65].map((x) => rect(x - 2.6, -BACK_ROW, 5.2, BACK_ROW, 0.1, 'rgb(43 26 38 / 22%)')),
      rect(-7.4, 0, 14.8, 0.5, 0.18, INK), rect(-1.5, -SOCKET, 3, SOCKET, 0.08, BONE),
    );
    const pole = rect(-0.09, -4.9, 0.18, 4.7, 0.09, '#a08d70');
    svg.append(pole);
    stemParts.songs.forEach(({ side, title, color }) => {
      const text = createShape('text', { x: side === 'a' ? -4.65 : 4.65, y: 0.37, 'text-anchor': 'middle', fill: color });
      text.textContent = title;
      svg.append(text);
    });
    const parts = stemParts.parts.map((part) => {
      const { id, side, kind, color } = part;
      const inner = createShape('g', { class: 'beat' }, ...DRAWINGS[kind](color, side));
      if (kind === 'vocals') [...inner.children].filter((shape) => shape.getAttribute('stroke') === INK && shape.getAttribute('d')?.endsWith('Z')).forEach((hat) => hat.setAttribute('fill', INK));
      const group = createShape('g', { class: 'part' }, inner);
      if (onPart) {
        group.style.cursor = 'pointer';
        group.addEventListener('click', () => onPart(id));
      }
      svg.append(group);
      return { ...part, group, inner, mouth: inner.querySelector('.mouth') };
    });
    container.append(svg);

    /** @param {object} view wie beim 3D-Gerät */
    function show({ parts: stacked, isSounding, isLowCut = false, levelOf }, isCalm = false) {
      const layout = towerMap.stackUp(stacked);
      pole.setAttribute('y', -Math.max(layout.height + (layout.hasHead ? -0.5 : 0.5), 1.8) - SOCKET);
      pole.setAttribute('height', Math.max(layout.height + (layout.hasHead ? -0.5 : 0.5), 1.8));
      parts.forEach((part) => {
        const { id, side, kind, group, inner, mouth } = part;
        const spot = layout.spots.get(id);
        const isOn = spot !== undefined;
        const home = towerMap.homeOf(part);
        const [x, y, scale] = isOn ? [0, -spot - SOCKET, layout.scale] : [home.x, home.y ? -BACK_ROW : 0, home.scale];
        const place = `translate(${x}px, ${y}px) scale(${scale})`;
        if (part.shown !== place) {
          part.shown = place;
          group.style.transform = place;
        }
        const isAwake = isSounding && isOn;
        const level = isAwake ? levelOf(id) : 0;
        const width = isLowCut && isOn && side === 'a' && ['drums', 'bass'].includes(kind) ? 0.65 : 1;
        const swell = isCalm ? 0 : level * 0.06;
        inner.style.transform = `scale(${(width * (1 + swell)).toFixed(3)}, ${(1 - swell).toFixed(3)})`;
        inner.classList.toggle('is-awake', isAwake);
        mouth?.setAttribute('ry', (0.03 + level * 0.2).toFixed(3));
      });
    }

    return { show };
  }

  window.Studio.createFlatTower = createFlatTower;
})();
