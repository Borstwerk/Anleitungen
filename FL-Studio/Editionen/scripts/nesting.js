/*
 * Wie die Puppen ineinander verschwinden. `progress` zählt die Schritte: 0 heißt alle stehen einzeln,
 * 1 heißt Fruity steckt in Producer, 3 heißt alle stecken in All Plugins. Dazwischen liegt die Bewegung.
 */
(() => {
  'use strict';

  const SCALES = [0.44, 0.6, 0.79, 1]; // Größe je Puppe, klein nach groß
  const DOLL = { height: 4.28, radius: 1.32, split: 1.72, wall: 0.1 };
  const GAP = 0.34;
  const LID = { up: 1.1, back: 2.35, tilt: -0.5 };
  const CLEARANCE = 0.3; // Abstand zum Rand beim Hineinspringen

  /** Weicher Übergang von 0 nach 1, während `value` von `from` nach `to` läuft. */
  function ease(value, from, to) {
    const part = Math.min(1, Math.max(0, (value - from) / (to - from)));
    return part * part * (3 - 2 * part);
  }

  const mix = (from, to, part) => from + (to - from) * part;

  /** Mitte jeder Puppe, wenn alle nebeneinander stehen. */
  const homes = SCALES.reduce((list, scale, index) => {
    const previous = list[index - 1];
    return [...list, previous === undefined ? 0 : previous + (SCALES[index - 1] + scale) * DOLL.radius + GAP];
  }, []);
  const leftEdge = (index) => homes[index] - SCALES[index] * DOLL.radius;
  const rightEdge = leftEdge(3) + 2 * DOLL.radius;
  const width = rightEdge - leftEdge(0);

  /** Sprung einer Puppe in die nächstgrößere: hoch, hinüber, hinein. */
  function hop(index, part) {
    const outer = SCALES[index + 1];
    const peak = outer * DOLL.split + CLEARANCE;
    const rise = ease(part, 0.18, 0.42);
    const fall = ease(part, 0.62, 0.84);
    return { x: mix(homes[index], homes[index + 1], ease(part, 0.3, 0.66)), y: fall ? mix(peak, outer * DOLL.wall, fall) : peak * rise };
  }

  /**
   * @returns {{ center: number, dolls: { x: number, y: number, isInside: boolean, lid: { y: number, z: number, tilt: number } }[] }}
   *   `center` ist die Mitte des Sichtbaren, `lid` die Lage des Oberteils gegenüber dem geschlossenen Zustand
   */
  function nestingAt(progress) {
    const step = Math.min(Math.floor(progress), 2);
    const part = progress - step;
    const carried = step < 3 ? hop(step, part) : null;
    const opening = ease(part, 0, 0.22) * (1 - ease(part, 0.8, 1));
    const dolls = SCALES.map((scale, index) => {
      const isHolding = index === step + 1;
      const lid = { y: 0, z: 0, tilt: 0 };
      if (isHolding) Object.assign(lid, { y: LID.up * scale * opening, z: LID.back * scale * opening, tilt: LID.tilt * opening });
      const position = index > step ? { x: homes[index], y: 0 } : { ...carried };
      if (index < step) position.y += SCALES.slice(index + 1, step + 1).reduce((sum, outer) => sum + outer * DOLL.wall, 0);
      return { ...position, lid, isInside: index < step || (index === step && part >= 1) };
    });
    return { center: (mix(leftEdge(step), leftEdge(step + 1), ease(part, 0.3, 1)) + rightEdge) / 2, dolls };
  }

  window.Studio.nesting = { SCALES, DOLL, width, homes, nestingAt };
})();
