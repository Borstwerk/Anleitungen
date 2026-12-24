/* Wo jedes Teil steht: auf dem Turm in der Mitte oder auf seinem Platz daneben. Gilt für 3D und Zeichnung. */
(() => {
  'use strict';

  const { parts } = window.Studio.stemParts;

  const HEIGHTS = { drums: 1.12, bass: 0.92, music: 1.02, vocals: 1.62 };
  const TALLEST = 4.75; // höhere Türme werden gestaucht
  const PODIUM = 1.05; // Höhe der hinteren Reihe
  /** Plätze neben dem Turm, für Song B gespiegelt. */
  const HOMES = {
    drums: { x: 3.4, y: 0, z: 1.25 }, bass: { x: 5.95, y: 0, z: 1.25 },
    vocals: { x: 3.4, y: PODIUM, z: -1.15 }, music: { x: 5.95, y: PODIUM, z: -1.15 },
  };
  const HOME_SCALE = 0.94;

  function homeOf({ side, kind }) {
    const { x, y, z } = HOMES[kind];
    return { x: side === 'a' ? -x : x, y, z, scale: HOME_SCALE };
  }

  /** @returns {{ spots: Map<string, number>, scale: number, height: number, hasHead: boolean }} Höhe über dem Sockel je steckendem Teil */
  function stackUp(stacked) {
    const inTower = parts.filter(({ id }) => stacked.has(id)); // schon von unten nach oben geordnet
    const total = inTower.reduce((sum, { kind }) => sum + HEIGHTS[kind], 0);
    const scale = Math.min(1, TALLEST / (total || 1));
    let height = 0;
    const spots = new Map(inTower.map(({ id, kind }) => {
      const spot = height;
      height += HEIGHTS[kind] * scale;
      return [id, spot];
    }));
    return { spots, scale, height, hasHead: inTower.at(-1)?.kind === 'vocals' };
  }

  window.Studio.towerMap = { HEIGHTS, TALLEST, PODIUM, HOMES, homeOf, stackUp };
})();
