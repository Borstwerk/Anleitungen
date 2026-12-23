/* Flache Ansicht: dieselben sechs Schichten als Schrägbild aus SVG, jede ein Knopf. */
(() => {
  'use strict';

  const { layers, layerIndex, groups, codeMap, layerPrints, explodedParts } = window.Studio;
  const { BATTERY } = explodedParts;

  const VIEW = { left: -10.4, top: -3.4, width: 20.8, plate: 7 };
  const GAP = { apart: 2.5, together: 0.42, opening: 2 }; // `opening` legt die gewählte Schicht frei
  const SLANT = 'matrix(0.96 0.17 -0.4 0.36 0 0)'; // legt eine Draufsicht schräg auf den Tisch
  const INK = '#2b1a26';

  const rect = (x, z, width, depth, fill, extra = '') => (
    `<rect x="${(x - width / 2).toFixed(2)}" y="${(z - depth / 2).toFixed(2)}" width="${width.toFixed(2)}" height="${depth.toFixed(2)}" fill="${fill}" ${extra}/>`);
  const text = (content, x, z, size, fill, extra = '') => `<text x="${x}" y="${z}" font-size="${size}" fill="${fill}" ${extra}>${content}</text>`;
  /** Platte mit sichtbarer Kante: dieselbe Form noch einmal darunter. */
  const slab = (width, depth, fill, edge, radius = 0.6) => (
    `<g transform="translate(0 0.4)"><g transform="${SLANT}">${rect(0, 0, width, depth, edge, `rx="${radius}"`)}</g></g>
     <g transform="${SLANT}">${rect(0, 0, width, depth, fill, `rx="${radius}" class="face"`)}</g>`);
  const onTop = (content) => `<g transform="${SLANT}">${content}</g>`;

  function drawIdeas({ keys, keySize }) {
    const draw = (offset, isEdge) => `<g transform="translate(0 ${offset})">${onTop(keys.map(({ x, z }, index) => {
      const { color } = groups[window.Studio.keys[index].group];
      return rect(x, z, keySize, keySize, color, `rx="0.22" ${isEdge ? 'class="key-edge"' : `class="face" data-key="${index}"`}`);
    }).join(''))}</g>`;
    return draw(0.34, true) + draw(0, false);
  }

  const drawDesign = ({ width, depth, keys, keySize, display, play }) => slab(width, depth, '#3a2233', '#22131d') + onTop(
    keys.map(({ x, z }) => rect(x, z, keySize, keySize, '#170c13', 'rx="0.22"')).join('')
    + rect(display.x, display.z, display.width, display.depth, '#170c13', 'rx="0.2"')
    + text('Lernmaschine 16', display.x - 2.4, display.z + 0.35, 0.95, '#ffc44d', 'class="lit"')
    + rect(play.x, play.z, keySize, keySize, '#f3bd2e', 'rx="0.22" class="lit"'));

  const drawCode = ({ width, depth }) => slab(width - 0.9, depth - 0.9, '#8fcbb0', '#4f8a70', 0.25) + onTop(
    codeMap.placeChips(width - 1.6, depth - 1.8).map(({ x, z, width: size, depth: length, kind, name }) => (
      rect(x, z, size, length, '#1d1219') + rect(x, z - length / 2 + 0.12, size, 0.24, codeMap.kinds[kind].color)
      + (size > 1.8 ? text(name, x, z + 0.3, Math.min(0.62, (size * 2) / name.length).toFixed(2), '#f0e2c4', 'text-anchor="middle"') : ''))).join(''));

  const drawHuman = () => slab(BATTERY.width, BATTERY.depth, '#f3bd2e', '#a87a10', 0.35) + onTop(
    text('Vision', -BATTERY.width / 2 + 0.4, 0.6, 1.9, INK) + rect(BATTERY.width / 2 - 0.5, 0, 1, BATTERY.depth, INK, 'rx="0.3"'));

  const drawRules = ({ width, depth }) => slab(width, depth, '#3a2233', '#22131d') + onTop(
    rect(0, 0, width - 0.6, depth - 0.6, '#5a3a4e', 'rx="0.35"')
    + layerPrints.rules.map((rule, index) => text(`${index + 1}  ${rule}`, -width / 2 + 0.9, -depth / 2 + 1.95 + index * 1.72, 0.98, '#f0e2c4')).join(''));

  const drawChecks = () => slab(11.4, 7.6, '#fbf2dc', '#c9b994', 0.05) + onTop(layerPrints.checks.map(({ text: label, isDone }, index) => (
    text(`${isDone ? '☑' : '☐'}  ${label}`, -5.1, -2.25 + index * 1.38, 0.98, isDone ? '#a23510' : INK))).join(''));

  const DRAWINGS = { ideas: drawIdeas, design: drawDesign, code: drawCode, human: drawHuman, rules: drawRules, checks: drawChecks };

  function createFlatLayers(container, onLayer) {
    const layout = window.Studio.createMachineLayout(false);
    const span = GAP.apart * (layers.length - 1) + GAP.opening;
    const height = span + VIEW.plate;
    // Von unten nach oben gezeichnet, damit die oberen Schichten die unteren verdecken.
    container.innerHTML = `<svg viewBox="${VIEW.left} ${VIEW.top} ${VIEW.width} ${height}">${[...layers].reverse().map(({ id, part, name }) => (
      `<g class="layer" data-layer="${id}" role="button" tabindex="0" aria-label="${part}: ${name}">${DRAWINGS[id](layout)}</g>`)).join('')}</svg>`;
    const nodes = Object.fromEntries([...container.querySelectorAll('.layer')].map((node) => [node.dataset.layer, node]));

    Object.entries(nodes).forEach(([id, node]) => {
      node.addEventListener('click', () => onLayer(id));
      node.addEventListener('keydown', (event) => {
        if (event.code !== 'Enter' && event.code !== 'Space') return;
        event.preventDefault();
        event.stopPropagation();
        onLayer(id);
      });
    });

    /** @param {{ isApart: boolean, hasBattery: boolean, selected: string }} scene */
    function show({ isApart, hasBattery, selected }) {
      const chosen = layerIndex(selected);
      const gap = isApart ? GAP.apart : GAP.together;
      const opening = isApart && chosen > 0 ? GAP.opening : 0;
      const top = (span - gap * (layers.length - 1) - opening) / 2;
      layers.forEach(({ id }, index) => {
        const x = id === 'human' && !hasBattery ? 5.2 : 0;
        const y = top + index * gap + (index >= chosen ? opening : 0);
        nodes[id].style.transform = `translate(${x}px, ${y}px)`;
        nodes[id].classList.toggle('is-selected', id === selected);
        nodes[id].setAttribute('aria-pressed', String(id === selected));
      });
      container.classList.toggle('is-dark', !hasBattery);
    }

    function hit(index, velocity) {
      container.querySelector(`[data-key="${index}"]`).animate(
        [{ filter: `brightness(${1 + 0.35 * velocity})` }, { filter: 'brightness(1)' }], { duration: 260, easing: 'ease-out' });
    }

    return { show, hit };
  }

  window.Studio.createFlatLayers = createFlatLayers;
})();
