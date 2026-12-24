/*
 * Maße des Tonarms und der Winkel, in dem seine Nadel auf einer Rille steht, für beide Ansichten.
 * Einheit ist der Radius der Platte, ihr Mittelpunkt der Nullpunkt. Winkel in Radiant: 0 zeigt nach rechts, π / 2 nach vorn.
 */
(() => {
  'use strict';

  const PIVOT = { x: 1.52, z: -0.75 };
  const LENGTH = 1.62;
  const REST_ANGLE = Math.PI / 2; // liegt neben der Platte

  const distance = Math.hypot(PIVOT.x, PIVOT.z);
  const toCenter = Math.atan2(-PIVOT.z, -PIVOT.x);

  /** Dreieck aus Lager, Nadel und Plattenmitte, die drei Seiten sind bekannt. */
  function angleAt(radius) {
    const cosine = (distance ** 2 + LENGTH ** 2 - radius ** 2) / (2 * distance * LENGTH);
    return toCenter - Math.acos(cosine);
  }

  window.Studio.tonearm = { PIVOT, LENGTH, REST_ANGLE, angleAt };
})();
