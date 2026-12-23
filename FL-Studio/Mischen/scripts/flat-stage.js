/* Die Mischbühne als Zeichnung, für die flache Ansicht. Auch hier lassen sich die Figuren verschieben. */
(() => {
  'use strict';

  const { tracks, limits, isAudible, spreadCrowd, createFlatDentures } = window.Studio;

  const WIDE = { width: 1200, height: 580, floor: { left: 130, right: 1070, back: 275, front: 495 }, space: 138 };
  const NARROW = { width: 640, height: 620, floor: { left: 85, right: 555, back: 275, front: 540 }, space: 104 };
  const QUIETEST_PLACE = -20;
  const SIZE = { back: 0.8, front: 1.08 };
  const NARROW_IN_MONO = 0.12;
  const NEEDLE = { floor: -30, top: 6, sweep: 66 }; // Dezibel und Grad

  const clamp = (value, { min, max }) => Math.min(Math.max(value, min), max);
  const snap = (value, { step }) => Math.round(value / step) * step;

  const eyes = (...points) => `
    <g class="open">${points.map(([x, y, r = 10]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6e3" stroke="#2b1a26" stroke-width="2"/><circle cx="${x}" cy="${y + 1}" r="${r * 0.45}" fill="#2b1a26"/>`).join('')}</g>
    <g class="shut" stroke="#2b1a26" stroke-width="3" stroke-linecap="round">${points.map(([x, y, r = 10]) => `<path d="M${x - r} ${y}h${2 * r}"/>`).join('')}</g>`;

  /** Füße stehen bei 0/0. */
  const FIGURES = {
    kick: `<path fill="#2b1a26" d="M-46 0-34-24H-14L-22 0zM46 0 34-24H14L22 0z"/><circle cy="-66" r="58" fill="#d9423f"/><circle cy="-66" r="47" fill="#fff6e3"/><ellipse cy="-46" rx="13" ry="9" fill="#2b1a26"/>${eyes([-16, -78, 12], [16, -78, 12])}`,
    clap: `<ellipse cy="-24" rx="44" ry="26" fill="#8d5aa8"/><path fill="#8d5aa8" d="M-50-30-66-84-42-90-26-36zM50-30 66-84 42-90 26-36z"/><path fill="#f6ecd6" stroke="#2b1a26" stroke-width="2" d="M-38-84Q-22-100-18-86L-24-74-28-138Q-44-152-58-138L-74-88Q-58-72-38-84zM38-84Q22-100 18-86L24-74 28-138Q44-152 58-138L74-88Q58-72 38-84z"/>${eyes([-14, -32], [14, -32])}`,
    hat: `<path fill="none" stroke="#8f8779" stroke-width="6" d="M0 0V-100M0-26-30 0M0-26 30 0"/><path fill="#d89a18" d="M-58-92Q0-76 58-92L4-84H-4z"/><path fill="#e9ab22" d="M-60-98Q0-138 60-98 0-90-60-98z"/>${eyes([-15, -122, 11], [15, -122, 11])}`,
    bass: `<path stroke="#2b1a26" stroke-width="7" d="M0 0V-20"/><path fill="#a35b2c" d="M0-10C54-10 56-52 30-64 24-70 40-80 35-94 28-112 10-108 0-112-10-108-28-112-35-94-40-80-24-70-30-64-56-52-54-10 0-10z"/><path fill="#2b1a26" d="M-7-104H7V-184Q0-194-7-184z"/><path stroke="#fff6e3" stroke-width="2" d="M-4-34V-176M4-34V-176"/><path fill="#fff6e3" d="M-14-46H14V-40H-14z"/>${eyes([-15, -90], [15, -90])}`,
    pad: `<path fill="#fff6e3" stroke="#d9423f" stroke-width="5" d="M-40-84-28-76-16-84-4-76 8-84 20-76 40-84V-10L28-16 16-8 4-16-8-8-20-16-40-10z"/><path fill="#3f6fb5" d="M-72-88-38-92V-4L-72-8zM72-88 38-92V-4L72-8z"/><g fill="#fff6e3"><circle cx="-55" cy="-22" r="4"/><circle cx="-55" cy="-36" r="4"/><circle cx="55" cy="-22" r="4"/><circle cx="55" cy="-36" r="4"/></g>${eyes([-55, -66, 12], [55, -66, 12])}`,
    lead: '<g transform="translate(55 -58)"><g data-dentures></g></g>',
  };

  const BACKDROP = `
    <g data-part="sun">
      <circle r="104" class="sun"/>
      <path class="scale" d="M-83.8-37.3A91.7 91.7 0 0 1 64-65.7"/><path class="scale is-hot" d="M64-65.7A91.7 91.7 0 0 1 83.8-37.3"/>
      <text y="-20">Master</text><path data-part="needle" class="needle" d="M-4 0 0-90 4 0z"/>
    </g>`;

  /**
   * @param {SVGSVGElement} drawing
   * @param {{ onSelect(name), onPlace(name, settings) }} handlers
   */
  function createFlatStage(drawing, { onSelect, onPlace }) {
    drawing.innerHTML = `
      <rect class="curtain" y="0" height="230"/><rect class="sky" y="14" height="222"/>${BACKDROP}
      <rect class="boards" y="222"/><path class="middle"/>
      <text class="mark" data-mark="left">links</text><text class="mark" data-mark="middle">laut</text><text class="mark" data-mark="right">rechts</text>
      <g data-part="crowd">${tracks.map(({ name, label }) => `
        <g class="figure" data-figure="${name}">
          <ellipse class="mud" cy="-2" rx="86" ry="17"/><ellipse class="spot" rx="76" ry="15"/>
          <g class="hall"><path d="M-78-60A78 78 0 0 1 78-60"/><path d="M-98-60A98 98 0 0 1 98-60"/></g>
          <g class="body">${FIGURES[name]}</g>
          <path class="belt" d="M-50-22Q0-8 50-22"/><text y="34">${label}</text>
        </g>`).join('')}</g>`;

    const part = (name) => drawing.querySelector(`[data-part=${name}]`);
    const figures = Object.fromEntries(tracks.map(({ name }) => [name, drawing.querySelector(`[data-figure=${name}]`)]));
    const dentures = createFlatDentures(drawing.querySelector('[data-dentures]'));
    const isNarrow = window.matchMedia('(max-width: 600px)');
    let layout = null;
    let mix = null;
    let selected = null;
    let drag = null; // { name, x, y, offsetX, offsetY }

    function layOut() {
      layout = isNarrow.matches ? NARROW : WIDE;
      const { width, height } = layout;
      const middle = width / 2;
      drawing.setAttribute('viewBox', `0 0 ${width} ${height}`);
      drawing.querySelector('.curtain').setAttribute('width', width);
      Object.entries({ x: width * 0.11, width: width * 0.78 }).forEach(([name, value]) => drawing.querySelector('.sky').setAttribute(name, value));
      Object.entries({ width, height: height - 222 }).forEach(([name, value]) => drawing.querySelector('.boards').setAttribute(name, value));
      drawing.querySelector('.middle').setAttribute('d', `M${middle} 236V${height - 34}`);
      part('sun').setAttribute('transform', `translate(${middle} 132)`);
      Object.entries({ left: 40, middle, right: width - 40 }).forEach(([name, x]) => {
        const mark = drawing.querySelector(`[data-mark=${name}]`);
        mark.setAttribute('x', x);
        mark.setAttribute('y', height - 12);
      });
      if (mix) render();
    }

    /* ---------- Platz und Einstellung ---------- */

    function toPlace({ pan, level }) {
      const { floor } = layout;
      const share = (Math.max(level, QUIETEST_PLACE) - QUIETEST_PLACE) / (limits.level.max - QUIETEST_PLACE);
      const middle = (floor.left + floor.right) / 2;
      return { x: middle + (pan / 100) * (floor.right - middle), y: floor.back + share * (floor.front - floor.back) };
    }

    function toSettings({ x, y }) {
      const { floor } = layout;
      const middle = (floor.left + floor.right) / 2;
      const share = (y - floor.back) / (floor.front - floor.back);
      return {
        pan: clamp(snap(((x - middle) / (floor.right - middle)) * 100, limits.pan), limits.pan),
        level: clamp(snap(QUIETEST_PLACE + share * (limits.level.max - QUIETEST_PLACE), limits.level), limits.level),
      };
    }

    function render() {
      const { floor, space } = layout;
      const middle = (floor.left + floor.right) / 2;
      const wishes = tracks.map(({ name }) => {
        const isCarried = drag?.name === name;
        const { x, y } = isCarried ? drag : toPlace(mix[name]);
        return { x: mix.master.isMono ? middle + (x - middle) * NARROW_IN_MONO : x, z: y, isFixed: isCarried };
      });
      const places = spreadCrowd(wishes, floor, space);
      tracks.forEach(({ name, needsLowCut }, index) => {
        const { x, z } = places[index];
        const share = (z - floor.back) / (floor.front - floor.back);
        const isHeard = isAudible(mix, name);
        const node = figures[name];
        node.style.transform = `translate(${x}px, ${z}px) scale(${SIZE.back + share * (SIZE.front - SIZE.back)})`;
        node.style.setProperty('--hall', mix[name].send / limits.send.max);
        node.classList.toggle('is-away', !isHeard);
        node.classList.toggle('has-mud', needsLowCut && !mix[name].hasLowCut);
        node.classList.toggle('has-belt', mix[name].isCompressed);
        node.classList.toggle('is-selected', name === selected);
        node.classList.toggle('is-carried', drag?.name === name);
      });
      // Wer weiter vorn steht, verdeckt die anderen.
      const order = tracks.map(({ name }, index) => ({ name, z: places[index].z })).sort((a, b) => a.z - b.z);
      const crowd = part('crowd');
      if (order.some(({ name }, index) => crowd.children[index] !== figures[name]) && !drag) crowd.append(...order.map(({ name }) => figures[name]));
    }

    /* ---------- Verschieben ---------- */

    function toDrawing({ clientX, clientY }) {
      const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(drawing.getScreenCTM().inverse());
      return { x, y };
    }

    Object.entries(figures).forEach(([name, node]) => {
      node.addEventListener('pointerdown', (event) => {
        const point = toDrawing(event);
        const place = toPlace(mix[name]);
        node.setPointerCapture(event.pointerId);
        onSelect(name);
        drag = { name, ...place, offsetX: point.x - place.x, offsetY: point.y - place.y };
      });
      node.addEventListener('pointermove', (event) => {
        if (drag?.name !== name) return;
        const { floor } = layout;
        const point = toDrawing(event);
        drag.x = clamp(point.x - drag.offsetX, { min: floor.left, max: floor.right });
        drag.y = clamp(point.y - drag.offsetY, { min: floor.back, max: floor.front });
        const { pan, level } = toSettings(drag);
        if (pan !== mix[name].pan || level !== mix[name].level) onPlace(name, { pan, level });
        else render();
      });
      ['pointerup', 'pointercancel'].forEach((type) => node.addEventListener(type, () => {
        if (!drag) return;
        drag = null;
        render();
      }));
    });
    isNarrow.addEventListener('change', layOut);
    layOut();

    return {
      setMix(next, name) {
        mix = next;
        selected = name;
        render();
      },
      /** @param {object} levels Ausschlag je Spur und des Masters, 1 entspricht 0 dB */
      setLevels(levels) {
        const decibels = clamp(20 * Math.log10(Math.max(levels.master, 1e-3)), { min: NEEDLE.floor, max: NEEDLE.top });
        const share = (decibels - NEEDLE.floor) / (NEEDLE.top - NEEDLE.floor);
        part('needle').setAttribute('transform', `rotate(${(share * 2 - 1) * NEEDLE.sweep})`);
        part('sun').classList.toggle('is-hot', decibels > 0);
        tracks.forEach(({ name }) => {
          figures[name].querySelector('.body').setAttribute('transform', `translate(0 ${-Math.min(levels[name] ?? 0, 1) * (mix[name].isCompressed ? 8 : 26)})`);
        });
        dentures.setMouth(Math.min(1, (levels.lead ?? 0) * 2.2));
      },
    };
  }

  window.Studio.createFlatStage = createFlatStage;
})();
