/* Die Maschine als Zeichnung, für die flache Ansicht. Bedient wird sie über die Tasten daneben. */
(() => {
  'use strict';

  const { reelMap } = window.Studio;
  const { CENTER, HUB, RADIUS, ROLLER, radiusOf, tangentOf } = reelMap;

  const NEEDLE_SWEEP = 48; // Grad nach jeder Seite
  const RINGS = 14;
  const SPOKES = [0, 120, 240];

  const spokes = SPOKES.map((angle) => `<path d="M0 0V-${RADIUS}" transform="rotate(${angle})" stroke="#3a2233" stroke-width=".36"/>`).join('');
  const reelOf = (side) => `
    <g transform="translate(${side * CENTER.x} ${-CENTER.y})">
      <circle r="${RADIUS}" fill="#d9c7a8"/>
      <g class="rings"></g>
      <g class="spinner">${spokes}<circle r="${RADIUS - 0.08}" fill="none" stroke="#3a2233" stroke-width=".16"/></g>
      <circle r="${HUB}" fill="#fff6e3" stroke="#2b1a26" stroke-width=".06"/><circle class="pupil" r=".27" fill="#2b1a26"/>
    </g>`;

  /** @param {HTMLElement} container */
  function createFlatMachine(container) {
    container.innerHTML = `
      <svg viewBox="-5.9 -5.6 11.8 7.1" role="img" aria-label="Tonbandmaschine mit zwei Spulen und Pegelanzeige">
        <rect x="-5.5" y="-5.4" width="11" height="5.6" rx=".25" fill="#f0e2c4"/>
        <path class="tape-left" fill="none" stroke="#6b4a3c" stroke-width=".09"/><path class="tape-right" fill="none" stroke-width=".09"/>
        ${reelOf(-1)}${reelOf(1)}
        <rect x="-1.6" y="-1.2" width="3.2" height=".62" rx=".12" fill="#2b1a26"/>
        <g fill="#cbb9a5"><rect x="-1.25" y="-1.1" width=".6" height=".5" rx=".08"/><rect x="-.3" y="-1.1" width=".6" height=".5" rx=".08"/><rect x=".65" y="-1.1" width=".6" height=".5" rx=".08"/></g>
        <g fill="#8d7c74"><circle cx="${-ROLLER.x}" cy="${-ROLLER.y}" r="${ROLLER.radius}"/><circle cx="${ROLLER.x}" cy="${-ROLLER.y}" r="${ROLLER.radius}"/></g>
        <rect x="-5.8" y="0" width="11.6" height="1.4" rx=".3" fill="#3a2233"/>
        <g transform="translate(-4.3 1.2)"><rect x="-1" y="-1.1" width="2" height="1.1" rx=".08" fill="#fff6e3"/>
          <path d="M-.62 -.55A.83 .83 0 0 1 .36 -.75" fill="none" stroke="#2b1a26" stroke-width=".05"/><path d="M.36 -.75A.83 .83 0 0 1 .62 -.55" fill="none" stroke="#d23b2b" stroke-width=".12"/>
          <path class="needle" d="M0 0V-.86" stroke="#2b1a26" stroke-width=".05"/></g>
        <text x="0" y=".95" text-anchor="middle" fill="#f0e2c4">Band läuft</text>
        <circle class="lamp" cx="4.8" cy=".7" r=".22"/>
      </svg>`;
    const [svg] = container.children;
    const find = (name) => [...svg.querySelectorAll(`.${name}`)];
    const spinners = find('spinner');
    const pupils = find('pupil');
    const rings = find('rings').map((group) => Array.from({ length: RINGS }, () => {
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      group.prepend(ring); // außen liegende Ringe zuerst, die inneren darüber
      return ring;
    }));
    const [[needle], [lamp], [left], [right]] = ['needle', 'lamp', 'tape-left', 'tape-right'].map(find);

    /** Siehe `show` in machine.js, dazu `turn`: Umdrehungen seit dem Start. */
    function show({ reels, tapeColor, needle: value, isRecording, isShocked, turn }) {
      reels.forEach((pieces, index) => {
        let total = 0;
        rings[index].forEach((ring, position) => {
          const piece = pieces[position];
          total += piece?.seconds ?? 0;
          ring.setAttribute('r', piece ? radiusOf(total) : 0);
          ring.setAttribute('fill', piece?.color ?? 'none');
        });
        const { from, to } = tangentOf(index ? 1 : -1, radiusOf(total));
        const corner = -ROLLER.y + ROLLER.radius;
        [left, right][index].setAttribute('d', `M${from.x} ${-from.y}L${to.x} ${-to.y}Q${to.x} ${corner} ${(index ? 1 : -1) * ROLLER.x} ${corner}H0`);
        spinners[index].setAttribute('transform', `rotate(${-turn * 360})`);
        pupils[index].setAttribute('r', isShocked ? 0.16 : 0.27);
      });
      right.setAttribute('stroke', tapeColor);
      needle.setAttribute('transform', `rotate(${(value * 2 - 1) * NEEDLE_SWEEP})`);
      lamp.setAttribute('fill', isRecording ? '#ff3b25' : '#5a1f1b');
    }
    return { show };
  }

  window.Studio.createFlatMachine = createFlatMachine;
})();
