/*
 * Die Kursplatte von oben als SVG: eine Rille je Station, außen beginnt es. Klein am Ende jeder Station, groß auf der
 * Startseite in der flachen Ansicht. `recordGrooves` gilt auch für die Platte in 3D.
 */
(() => {
  'use strict';

  const SIZE = 100; // Radius im SVG
  const GROOVES = { outer: 0.965, inner: 0.27, gap: 0.012 }; // Anteile des Radius
  const LABEL = 0.24;
  const VINYL = '#1f1019';
  const OPACITY = { done: 1, ready: 0.3, planned: 0 };

  /** Innen- und Außenrand einer Rille als Anteil des Radius. */
  function grooveAt(index, count) {
    const width = (GROOVES.outer - GROOVES.inner) / count;
    const outer = GROOVES.outer - index * width;
    return { outer, inner: outer - width + GROOVES.gap, middle: outer - (width - GROOVES.gap) / 2 };
  }

  /** Nummer der Rille an einer Stelle oder -1, etwa auf dem Etikett. */
  function grooveIndexAt(share, count) {
    const index = Math.floor(((GROOVES.outer - share) / (GROOVES.outer - GROOVES.inner)) * count);
    return index >= 0 && index < count ? index : -1;
  }

  const createShape = (name, attributes) => {
    const shape = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attributes).forEach(([key, value]) => shape.setAttribute(key, value));
    return shape;
  };

  /**
   * @param {{ color: string, state: string }[]} stations
   * @returns {{ svg, disc, grooves, update({ done: boolean[], current: number }) }} `disc` dreht sich, alles Weitere kann daneben liegen
   */
  function createRecordDisc(stations) {
    const svg = createShape('svg', { viewBox: `${-SIZE} ${-SIZE} ${2 * SIZE} ${2 * SIZE}`, 'aria-hidden': 'true' });
    const disc = createShape('g', {});
    disc.append(createShape('circle', { r: SIZE, fill: VINYL }));
    const grooves = stations.map(({ color }, index) => {
      const { inner, outer, middle } = grooveAt(index, stations.length);
      const groove = createShape('circle', { r: middle * SIZE, fill: 'none', stroke: color, 'stroke-width': (outer - inner) * SIZE });
      disc.append(groove);
      return groove;
    });
    const marker = createShape('circle', { fill: 'none', stroke: '#fff6e3', 'stroke-width': 1.6 });
    disc.append(
      createShape('circle', { r: LABEL * SIZE, fill: '#f0e2c4' }),
      createShape('rect', { x: -1.2, y: -LABEL * SIZE, width: 2.4, height: LABEL * SIZE * 0.7, fill: '#2b1a26' }),
      createShape('circle', { r: 2.6, fill: '#2b1a26' }),
      marker,
    );
    svg.append(disc);

    function update({ done, current }) {
      grooves.forEach((groove, index) => {
        groove.setAttribute('stroke-opacity', done[index] ? OPACITY.done : OPACITY[stations[index].state]);
      });
      marker.setAttribute('visibility', current < 0 ? 'hidden' : 'visible');
      if (current >= 0) marker.setAttribute('r', grooveAt(current, stations.length).outer * SIZE);
    }

    return { svg, disc, grooves, update };
  }

  Object.assign(window.Studio, { createRecordDisc, recordGrooves: { grooveAt, grooveIndexAt, LABEL, VINYL, OPACITY } });
})();
