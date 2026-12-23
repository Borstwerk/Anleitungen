/* Ein Takt als Kreis in SVG: Schritt 1 oben, dann im Uhrzeigersinn. Schläge auf derselben Spur bilden eine Form. */
(() => {
  'use strict';

  const { drumTracks, groove: rules } = window.Studio;

  const SVG = 'http://www.w3.org/2000/svg';
  const OUTER_RADIUS = 44;
  const INNER_RADIUS = 15;
  const DOT_SIZE = { min: 1.2, reach: 2.6 };

  function shape(name, attributes, parent) {
    const node = document.createElementNS(SVG, name);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    parent.append(node);
    return node;
  }

  function pointAt(step, radius) {
    const angle = (step / rules.STEPS) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  }

  /**
   * @param {SVGElement} svg leeres SVG-Element
   * @param {object} groove
   * @param {{ outline?: string }} options Spur, deren Schläge zu einer Form verbunden werden
   */
  function drawDial(svg, groove, { outline } = {}) {
    svg.setAttribute('viewBox', '-50 -50 100 100');
    svg.replaceChildren();
    const used = drumTracks.filter(({ id }) => groove.rows[id].some(({ level }) => level));
    const gap = Math.min(7, (OUTER_RADIUS - INNER_RADIUS) / Math.max(used.length - 1, 1));

    for (let step = 0; step < rules.STEPS; step++) {
      const from = pointAt(step, INNER_RADIUS - 6);
      const to = pointAt(step, OUTER_RADIUS + 4);
      const line = shape('line', { x1: from.x, y1: from.y, x2: to.x, y2: to.y }, svg);
      line.setAttribute('class', step % 4 ? 'dial-step' : 'dial-beat');
    }
    used.forEach(({ id, color }, ring) => {
      const radius = OUTER_RADIUS - ring * gap;
      const hits = groove.rows[id].flatMap(({ level, roll }, step) => (level
        ? [{ ...pointAt(step + rules.offsetOf(groove, id, step), radius), size: rules.LEVELS[level].velocity, roll }] : []));
      shape('circle', { r: radius, class: 'dial-ring' }, svg);
      if (outline === id) {
        shape('polygon', { points: hits.map(({ x, y }) => `${x},${y}`).join(' '), stroke: color, class: 'dial-outline' }, svg);
      }
      hits.forEach(({ x, y, size, roll }) => {
        const dot = shape('circle', { cx: x, cy: y, r: DOT_SIZE.min + DOT_SIZE.reach * size, fill: color }, svg);
        if (roll > 1) dot.setAttribute('class', 'dial-roll');
      });
    });
    return shape('line', { x1: 0, y1: 0, x2: 0, y2: -48, class: 'dial-hand' }, svg);
  }

  window.Studio.drawDial = drawDial;
})();
