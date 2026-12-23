/*
 * Die Fahne, die auf jedem fertigen Modell weht.
 *
 * Ein Modell ist eine Liste von Bauteilen in der Reihenfolge der Schritte. Jedes Bauteil liefert
 *   `meshes`  Körper in Modellkoordinaten: x nach rechts, y nach oben, Boden bei y = 0
 *   `facing`  'front' oder 'top': welche Seite im Gießrahmen nach vorn zeigt
 *   `animate` optional: bewegt das eingebaute Teil. Bekommt { pulse, beat }, `pulse` fällt nach jedem Anschlag von 1 auf 0
 *   `extras`  optional: Körper, die beim Einpassen in den Rahmen nicht mitzählen
 */
(() => {
  'use strict';

  const { COLORS, createMaterial } = window.Studio.kit;
  const { box, rod, pivot, label } = window.Studio.shapes;

  function createFlag(color, { x, y, z }) {
    const pole = rod(0.05, 1.5, createMaterial(COLORS.ink), { x, y: y + 0.75, z });
    const cloth = pivot({ x, y: y + 1.18, z },
      box(1.15, 0.56, 0.05, createMaterial(color), { x: x + 0.6, y: y + 1.18, z }),
      label(1.1, 0.5, 'Fertig', COLORS.ink, { x: x + 0.6, y: y + 1.18, z: z + 0.03 }));
    return {
      meshes: [pole, cloth], facing: 'front',
      animate({ beat }) { cloth.rotation.y = Math.sin(beat * Math.PI) * 0.22; },
    };
  }

  window.Studio.createFlag = createFlag;
})();
