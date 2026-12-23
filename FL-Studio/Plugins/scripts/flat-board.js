/* Pedalbrett der flachen Ansicht: sechs gezeichnete Tiere auf ihren Pedalen, in der Reihenfolge der Kette. */
(() => {
  'use strict';

  const { pedals } = window.Studio;
  const PITCH = 200;
  const FLOOR = 178;
  const ROW = 250;

  const eyes = (...points) => `
    <g class="open">${points.map(([x, y, r = 9]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6e3" stroke="#2b1a26" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#2b1a26"/>`).join('')}</g>
    <g class="shut" stroke="#2b1a26" stroke-width="3" stroke-linecap="round">${points.map(([x, y, r = 9]) => `<path d="M${x - r} ${y}h${2 * r}"/>`).join('')}</g>`;

  const frog = (x, scale) => `<g transform="translate(${x} 0) scale(${scale})"><path fill="#5aa06f" d="M-34 0Q-42-20-28-34L-26-58A12 12 0 0 1-4-54H4A12 12 0 0 1 26-58L28-34Q42-20 34 0z"/><ellipse cx="0" cy="-16" rx="19" ry="12" fill="#f4e3a1"/><path d="M-18-34Q0-22 18-34" fill="none" stroke="#2b1a26" stroke-width="3"/>${eyes([-15, -58], [15, -58])}</g>`;
  const parrot = (x, scale) => `<g transform="translate(${x} 0) scale(${scale})"><path fill="#4d9a57" d="M-26 0Q-36-60-14-78H14Q36-60 26 0z"/><path fill="#3f5fa8" d="M-28-10Q-44-44-22-62zM28-10Q44-44 22-62z"/><circle cy="-88" r="26" fill="#e0574a"/><path fill="#f3bd2e" d="M-10-84H10L0-60zM-10-112-4-132 2-113 10-130 10-110z"/>${eyes([-13, -95, 7], [13, -95, 7])}</g>`;

  const quills = Array.from({ length: 15 }, (_, index) => {
    const angle = Math.PI * (index / 14);
    const point = (radius, turn = 0) => `${Math.round(-Math.cos(angle + turn) * radius)} ${Math.round(-30 - Math.sin(angle + turn) * radius)}`;
    return `M${point(48, -0.09)}L${point(82)}L${point(48, 0.09)}z`;
  }).join('');

  /** Mitte der Standfläche bei 0/0. */
  const ANIMALS = {
    distortion: `<path fill="#4a2a1c" d="${quills}"/><path fill="#8a5a3c" d="M-60 0A60 58 0 0 1 60 0z"/><ellipse cy="-20" rx="34" ry="22" fill="#f2cfa0"/><circle cy="-20" r="7" fill="#2b1a26"/>${eyes([-16, -40, 8], [16, -40, 8])}`,
    filter: `<path fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" d="M4-88Q0-122-22-124M4-88Q8-122 30-124M4-88V-128"/><path fill="#4f86b5" d="M-60-46Q-92-60-92-96-74-94-72-82-62-96-46-90-52-70-40-58 0-94 48-74 78-60 74-36L-10-30Q-50-24-60-46z"/><path fill="#dbe9ee" d="M74-26Q60 0 10 0-40 0-54-34L-10-22z"/><path stroke="#dbe9ee" stroke-width="4" d="M6-34V-18M20-36V-18M34-36V-20M48-38V-22M62-38V-24"/>${eyes([38, -54, 8])}`,
    chorus: frog(-52, 0.82) + frog(52, 0.82) + frog(0, 1.12),
    stutter: `<path fill="#8b5d3b" d="M-62 0V-128H-22V0z"/><ellipse cx="-42" cy="-128" rx="20" ry="6" fill="#e8c48d"/><path fill="#33222d" d="M10-10Q-2-60 14-84A24 24 0 1 1 44-62Q50-30 36 6z"/><path fill="#f6ecd6" d="M10-22Q0-56 14-74L22-20z"/><path fill="#d9423f" d="M22-108 34-134 40-112 56-124 50-100z"/><path fill="#e9ab22" d="M14-92-22-86 14-78z"/>${eyes([24, -88, 7])}`,
    delay: parrot(-48, 1.05) + parrot(24, 0.76) + parrot(72, 0.5),
    reverb: `<path fill="#8d7a9c" d="M-78 0V-70A78 78 0 0 1 78-70V0z"/><path fill="#2f2138" d="M-58 0V-68A58 58 0 0 1 58-68V0z"/><path fill="#c98ba0" d="M0-92-46-98-52-62-38-70-30-52-16-66 0-52 16-66 30-52 38-70 52-62 46-98z"/><ellipse cy="-84" rx="17" ry="26" fill="#5b4468"/><circle cy="-50" r="16" fill="#5b4468"/><path fill="#c98ba0" d="M-14-42-10-22-3-37zM14-42 10-22 3-37z"/>${eyes([-7, -50, 5], [7, -50, 5])}`,
  };

  /** @param {SVGElement} drawing */
  function createFlatBoard(drawing) {
    drawing.innerHTML = `<path class="cord"/>${pedals.map(({ name, effect, color }) => `
      <g class="pedal" data-pedal="${name}">
        <rect x="-88" y="${FLOOR}" width="176" height="64" rx="12" fill="${color}"/><text y="${FLOOR + 41}">${effect}</text>
        <g transform="translate(0 ${FLOOR})">${ANIMALS[name]}</g>
      </g>`).join('')}`;

    const cord = drawing.querySelector('.cord');
    const isNarrow = window.matchMedia('(max-width: 600px)');
    let current = [];

    /** Auf schmalen Bildschirmen stehen je drei Pedale in zwei Reihen, sonst wären die Schilder nicht lesbar. */
    function render() {
      const perRow = isNarrow.matches ? pedals.length / 2 : pedals.length;
      const width = PITCH * perRow;
      const rows = pedals.length / perRow;
      drawing.setAttribute('viewBox', `0 0 ${width} ${ROW * rows}`);
      cord.setAttribute('d', Array.from({ length: rows }, (_, row) => `M0 ${row * ROW + FLOOR + 32}H${width}`).join(''));
      current.forEach(({ name, isAwake }, index) => {
        const pedal = drawing.querySelector(`[data-pedal=${name}]`);
        pedal.style.transform = `translate(${(index % perRow + 0.5) * PITCH}px, ${Math.floor(index / perRow) * ROW}px)`;
        pedal.classList.toggle('is-asleep', !isAwake);
      });
    }
    isNarrow.addEventListener('change', render);

    return {
      /** @param {{ name: string, isAwake: boolean }[]} order */
      setOrder(order) {
        current = order;
        render();
      },
    };
  }

  window.Studio.createFlatBoard = createFlatBoard;
})();
