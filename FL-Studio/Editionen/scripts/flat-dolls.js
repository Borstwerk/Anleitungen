/* Flache Ansicht: dieselben vier Puppen als Zeichnung. Zusammengesteckt stehen sie voreinander, die kleinste vorn. */
(() => {
  'use strict';

  const { editions, nesting, dollShape } = window.Studio;
  const { OUTLINE, LOOKS, SKIN, CHEEK, INK } = dollShape;
  const { SCALES, DOLL, homes, width } = nesting;

  const MARGIN = 0.12;
  const FACE_Y = 3.3;

  /** Umriss als glatte Kurve durch alle Punkte, rechts hinauf und links hinunter. */
  function toPath(points) {
    const middle = ([ax, ay], [bx, by]) => `${((ax + bx) / 2).toFixed(3)} ${(-(ay + by) / 2).toFixed(3)}`;
    const curves = points.slice(1).map((point, index) => `Q${points[index][0].toFixed(3)} ${(-points[index][1]).toFixed(3)} ${middle(points[index], point)}`);
    return `M${middle(points.at(-1), points[0])}${curves.join('')}Z`;
  }

  const leftSide = [...OUTLINE].reverse().map(([x, y]) => [-x, y]);
  const SHAPE = toPath([...OUTLINE, ...leftSide, OUTLINE[0], OUTLINE[1]]);

  const dollSvg = ({ id, name }) => {
    const look = LOOKS[id];
    return `<clipPath id="clip-${id}"><path d="${SHAPE}"/></clipPath>
      <g class="paint" clip-path="url(#clip-${id})">
        <rect x="-2" y="-5" width="4" height="5" fill="${look.scarf}"/>
        <rect x="-2" y="-2.62" width="4" height="2.62" fill="${look.dress}"/>
        <rect x="-2" y="-2.7" width="4" height="0.16" fill="${look.petal}"/>
        <rect x="-2" y="-0.34" width="4" height="0.34" fill="${INK}"/>
        <ellipse cx="0" cy="-1.42" rx="0.93" ry="1" fill="${look.apron}"/>
        <ellipse cx="0" cy="${-FACE_Y}" rx="0.72" ry="0.71" fill="${look.petal}"/>
        <ellipse cx="0" cy="${-FACE_Y}" rx="0.64" ry="0.64" fill="${look.hair}"/>
        <ellipse cx="0" cy="${-FACE_Y + 0.12}" rx="0.56" ry="0.5" fill="${SKIN}"/>
        <circle cx="-0.36" cy="${-FACE_Y + 0.24}" r="0.1" fill="${CHEEK}"/><circle cx="0.36" cy="${-FACE_Y + 0.24}" r="0.1" fill="${CHEEK}"/>
        <g class="eyes" transform-origin="0 ${-FACE_Y + 0.08}"><circle cx="-0.23" cy="${-FACE_Y + 0.08}" r="0.08" fill="${INK}"/><circle cx="0.23" cy="${-FACE_Y + 0.08}" r="0.08" fill="${INK}"/></g>
        <ellipse class="mouth" cx="0" cy="${-FACE_Y + 0.4}" rx="0.11" ry="0.03" fill="#a3202c"/>
        <text x="0" y="-1.28" textLength="${Math.min(1.4, name.length * 0.24)}" lengthAdjust="spacingAndGlyphs">${name}</text>
      </g>
      <path class="line" d="${SHAPE}"/>`;
  };

  /** @param {(id: string) => void} onDoll */
  function createFlatDolls(container, onDoll) {
    const left = -SCALES[0] * DOLL.radius - MARGIN;
    container.innerHTML = `<svg viewBox="${left} ${-DOLL.height - MARGIN} ${width + 2 * MARGIN} ${DOLL.height + 2 * MARGIN}">
      ${[...editions].reverse().map((edition) => `<g class="doll" data-id="${edition.id}" role="button" tabindex="0" aria-label="${edition.name}">${dollSvg(edition)}</g>`).join('')}</svg>`;
    const dolls = editions.map(({ id }) => container.querySelector(`[data-id=${id}]`));
    const mouths = dolls.map((doll) => doll.querySelector('.mouth'));
    dolls.forEach((doll) => {
      doll.addEventListener('click', () => onDoll(doll.dataset.id));
      doll.addEventListener('keydown', (event) => {
        if (!['Enter', ' '].includes(event.key)) return;
        event.preventDefault();
        onDoll(doll.dataset.id);
      });
    });

    return {
      /** @param {{ count: number, isNested: boolean }} scene */
      show({ count, isNested }) {
        dolls.forEach((doll, index) => {
          const place = isNested && index < count ? homes[count - 1] : homes[index];
          doll.style.transform = `translate(${place}px, 0) scale(${SCALES[index]})`;
          doll.classList.toggle('is-asleep', index >= count);
          doll.setAttribute('aria-pressed', String(index === count - 1));
        });
      },
      sing(mouthsOpen) {
        mouths.forEach((mouth, index) => mouth.setAttribute('ry', 0.03 + 0.1 * (mouthsOpen?.[editions[index].id] ?? 0)));
      },
    };
  }

  window.Studio.createFlatDolls = createFlatDolls;
})();
