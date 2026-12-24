/* Maße der beiden Spulen, für 3D und Zeichnung. */
(() => {
  'use strict';

  const { TAPE_LENGTH } = window.Studio;

  const HUB = 0.62; // Halbmesser des leeren Wickelkerns
  const FULL = 1.78;
  const RADIUS = 1.95; // Spule samt Rand
  const CENTER = { x: 2.55, y: 3.05 };
  const BLANK = '#6b4a3c'; // unbespieltes Band
  const SILENCE = '#f0e2c4'; // bespielt, aber still
  const ROLLER = { x: 3.95, y: 0.72, radius: 0.2 };

  /** Halbmesser des Wickels, wenn so viele Sekunden Band darauf liegen. Gleich viel Band ist gleich viel Fläche. */
  const radiusOf = (seconds) => Math.sqrt(HUB ** 2 + (Math.min(Math.max(seconds, 0), TAPE_LENGTH) / TAPE_LENGTH) * (FULL ** 2 - HUB ** 2));

  /** Punkt, an dem das Band den Wickel verlässt: Tangente von der Rolle, außen herum. `side` ist -1 links und 1 rechts. */
  function tangentOf(side, radius) {
    const center = { x: side * CENTER.x, y: CENTER.y };
    const roller = { x: side * (ROLLER.x + ROLLER.radius), y: ROLLER.y };
    const [dx, dy] = [roller.x - center.x, roller.y - center.y];
    const angle = Math.atan2(dy, dx) + side * Math.acos(Math.min(1, radius / Math.hypot(dx, dy)));
    return { from: { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius }, to: roller };
  }

  window.Studio.reelMap = { HUB, FULL, RADIUS, CENTER, ROLLER, BLANK, SILENCE, radiusOf, tangentOf };
})();
