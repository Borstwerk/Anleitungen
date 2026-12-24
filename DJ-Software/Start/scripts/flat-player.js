/* Der Plattenspieler von oben als SVG, für die flache Ansicht: Rille antippen setzt die Nadel auf. */
(() => {
  'use strict';

  const { createRecordDisc, recordGrooves, tonearm } = window.Studio;

  const RADIUS = 100;
  const VIEW = '-108 -108 292 216';
  const DEGREES = 180 / Math.PI;

  /** @param {boolean} isCalm dann dreht sich die Platte nicht, nur der Arm wandert */
  function createFlatPlayer(container, stations, { isCalm, onGroove }) {
    const { svg, disc, grooves, update } = createRecordDisc(stations);
    svg.setAttribute('viewBox', VIEW);
    const { x, z } = tonearm.PIVOT;
    const length = tonearm.LENGTH * RADIUS;
    svg.insertAdjacentHTML('beforeend', `
      <g transform="translate(${x * RADIUS} ${z * RADIUS})">
        <circle r="17" fill="#2b1a26"/>
        <g class="flat-arm">
          <path d="M-26 0H${length - 14}" stroke="#fff6e3" stroke-width="4.5" stroke-linecap="round"/>
          <rect x="-34" y="-9" width="17" height="18" rx="3" fill="#2b1a26"/>
          <rect x="${length - 16}" y="-5" width="21" height="10" rx="2" fill="#ee6a34"/>
          <circle cx="${length}" r="1.8" fill="#2b1a26"/>
        </g>
        <circle r="7" fill="#fff6e3"/>
      </g>`);
    const arm = svg.querySelector('.flat-arm');
    grooves.forEach((groove, index) => {
      groove.style.cursor = 'pointer';
      groove.style.pointerEvents = 'stroke';
      groove.addEventListener('click', () => onGroove(index));
    });
    container.append(svg);

    return {
      press: (done, current) => update({ done, current }),
      show({ groove, progress, turns }) {
        const { outer, inner } = recordGrooves.grooveAt(Math.max(groove, 0), stations.length);
        const angle = groove < 0 ? tonearm.REST_ANGLE : tonearm.angleAt(outer - (outer - inner) * progress);
        arm.setAttribute('transform', `rotate(${angle * DEGREES})`);
        if (!isCalm) disc.setAttribute('transform', `rotate(${(turns % 1) * 360})`);
      },
    };
  }

  window.Studio.createFlatPlayer = createFlatPlayer;
})();
