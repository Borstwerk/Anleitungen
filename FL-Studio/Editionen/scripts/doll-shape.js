/* Umriss und Farben der Puppen, gemeinsam für 3D und flache Ansicht. Maße für die größte Puppe, y ist die Höhe. */
(() => {
  'use strict';

  const OUTLINE = [
    [1, 0], [1.1, 0.06], [1.2, 0.42], [1.3, 0.95], [1.32, 1.4], [1.26, 1.85], [1.1, 2.3], [0.95, 2.62], [0.93, 2.82],
    [1, 3.1], [1.03, 3.38], [0.96, 3.74], [0.75, 4.05], [0.42, 4.23], [0, 4.28],
  ];

  /** Tuch, Kleid, Schürze, Haar und Muster. */
  const LOOKS = {
    F: { scarf: '#e9ab22', dress: '#c8401d', apron: '#f7ecd4', hair: '#8f3d1c', petal: '#ee6a34', leaf: '#5f8a55', icon: 'steps' },
    P: { scarf: '#d9482b', dress: '#285f63', apron: '#f7ecd4', hair: '#2b1a26', petal: '#e9ab22', leaf: '#a9d6bf', icon: 'microphone' },
    S: { scarf: '#2f7d6b', dress: '#7a2a4f', apron: '#f7ecd4', hair: '#c98a2b', petal: '#efa3a6', leaf: '#a9d6bf', icon: 'stutter' },
    A: { scarf: '#2d4f8f', dress: '#ee6a34', apron: '#f7ecd4', hair: '#4a2618', petal: '#e9ab22', leaf: '#8fbcd6', icon: 'choir' },
  };
  const SKIN = '#f6d3ae';
  const CHEEK = '#e98a72';
  const INK = '#2b1a26';

  /**
   * Zeichen auf der Schürze: was diese Edition dazubringt. Mitte bei 0/0, etwa eine Einheit hoch, y nach unten.
   * @param {CanvasRenderingContext2D} pen
   */
  const ICONS = {
    steps(pen, look) {
      const isOn = [1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0];
      isOn.forEach((on, index) => {
        pen.fillStyle = on ? look.dress : '#d9c39b';
        pen.beginPath();
        pen.roundRect(-0.48 + (index % 4) * 0.25, -0.36 + Math.floor(index / 4) * 0.25, 0.2, 0.2, 0.05);
        pen.fill();
      });
    },
    microphone(pen, look) {
      pen.fillStyle = look.dress;
      pen.beginPath();
      pen.roundRect(-0.17, -0.5, 0.34, 0.58, 0.17);
      pen.fill();
      pen.strokeStyle = look.scarf;
      pen.lineWidth = 0.08;
      pen.lineCap = 'round';
      pen.beginPath();
      pen.arc(0, -0.06, 0.3, 0, Math.PI);
      pen.moveTo(0, 0.24);
      pen.lineTo(0, 0.44);
      pen.moveTo(-0.2, 0.44);
      pen.lineTo(0.2, 0.44);
      pen.stroke();
    },
    stutter(pen, look) {
      [0.5, 0.5, 0.5, 0.5].forEach((height, index) => {
        const x = -0.48 + index * 0.25;
        pen.fillStyle = index % 2 ? look.scarf : look.dress;
        pen.beginPath();
        pen.moveTo(x, 0.34);
        pen.lineTo(x, 0.34 - height * 1.4);
        pen.lineTo(x + 0.2, 0.34 - height * 0.35);
        pen.lineTo(x + 0.2, 0.34);
        pen.fill();
      });
    },
    choir(pen, look) {
      [[-0.32, 0.12], [0, -0.12], [0.32, 0.12]].forEach(([x, y], index) => {
        pen.fillStyle = [look.scarf, look.dress, look.scarf][index];
        pen.beginPath();
        pen.ellipse(x, y + 0.2, 0.12, 0.09, -0.35, 0, Math.PI * 2);
        pen.fill();
        pen.fillRect(x + 0.07, y - 0.36, 0.045, 0.55);
      });
      pen.fillStyle = look.dress;
      pen.beginPath();
      pen.moveTo(-0.25, -0.24);
      pen.lineTo(0.435, -0.5);
      pen.lineTo(0.435, -0.38);
      pen.lineTo(-0.25, -0.12);
      pen.fill();
    },
  };

  window.Studio.dollShape = { OUTLINE, LOOKS, SKIN, CHEEK, INK, ICONS };
})();
