/* Aufnahmekabine der flachen Ansicht. Die Zeichnung steht als SVG im HTML, hier bewegt sie sich mit den Einstellungen. */
(() => {
  'use strict';

  const RAIL = { near: 985, far: 150 }; // Mund ganz nah und ganz weit weg, in SVG-Einheiten

  /** @param {SVGElement} drawing */
  function createFlatBooth(drawing) {
    const [singer, foam, filter] = ['singer', 'foam', 'filter'].map((name) => drawing.querySelector(`[data-part=${name}]`));
    const { setMouth, rest } = window.Studio.createFlatDentures(singer);

    return {
      setMouth, rest,
      /** @param {number} share Platz auf der Schiene, 0 am Mikrofon und 1 am anderen Ende */
      setSettings({ hasFoam, hasFilter }, share) {
        singer.setAttribute('transform', `translate(${RAIL.near + (RAIL.far - RAIL.near) * share} 118)`);
        foam.style.display = hasFoam ? '' : 'none';
        filter.style.display = hasFilter ? '' : 'none';
      },
    };
  }

  window.Studio.createFlatBooth = createFlatBooth;
})();
