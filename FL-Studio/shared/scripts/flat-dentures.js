/* Das Gebiss als flache Zeichnung für die Ansichten ohne 3D. */
(() => {
  'use strict';

  const JAW = { upper: -24, lower: 14 }; // Grad bei ganz offenem Mund
  const RESTING_MOUTH = 0.3;
  const DRAWING = `
    <g data-jaw="upper">
      <path fill="#c4342f" d="M-110 0V-34Q-104 -62 -60 -62H-24Q0 -58 0 -22V-14H-86z"/>
      <path class="teeth" fill="#fff6e3" stroke="#2b1a26" stroke-width="2" d="M-84 -16H-2V4Q-12 12 -22 4 -32 12 -42 4 -52 12 -62 4 -72 12 -82 4z"/>
      <circle fill="#fff6e3" stroke="#2b1a26" stroke-width="2" cx="-52" cy="-70" r="17"/><circle fill="#2b1a26" cx="-44" cy="-72" r="7"/>
    </g>
    <g data-jaw="lower">
      <path class="teeth" fill="#fff6e3" stroke="#2b1a26" stroke-width="2" d="M-84 26H-4V10Q-14 2 -24 10 -34 2 -44 10 -54 2 -64 10 -74 2 -84 10z"/>
      <path fill="#c4342f" d="M-110 0V26Q-106 46 -64 46H-28Q-4 44 -2 22H-86z"/>
    </g>
    <path fill="#ee6a34" d="M-92 58V50Q-90 42 -78 42H-40Q-22 44 -20 58z"/>`;

  /** Zeichnet das Gebiss in eine SVG-Gruppe. Der Mund liegt bei 0, die Füße stehen bei y = 58. */
  function createFlatDentures(group) {
    group.innerHTML = DRAWING;
    const [upper, lower] = ['upper', 'lower'].map((name) => group.querySelector(`[data-jaw=${name}]`));

    function setMouth(opening) {
      upper.setAttribute('transform', `rotate(${JAW.upper * opening})`);
      lower.setAttribute('transform', `rotate(${JAW.lower * opening})`);
    }

    setMouth(RESTING_MOUTH);
    return { setMouth, rest: () => setMouth(RESTING_MOUTH) };
  }

  window.Studio.createFlatDentures = createFlatDentures;
})();
