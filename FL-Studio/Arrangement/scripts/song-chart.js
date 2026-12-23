/* Der Song als flache Zeichnung: Türme aus Spuren, darüber die Energiekurve, darunter die Namen. */
(() => {
  'use strict';

  const { songForm, createEnergyCurve, CURVE_TOP } = window.Studio;
  const { TRACKS, TRACK_NAMES, SECTIONS } = songForm;

  const SVG = 'http://www.w3.org/2000/svg';
  const WIDTH = 1000;
  const HEIGHT = 100;
  const STEP = 2;

  const createElement = (className, tag = 'div') => Object.assign(document.createElement(tag), { className });

  /** Linie entlang der Energiekurve, unterbrochen, wo Stille herrscht. */
  function railPath({ total, gaps, heightAt }) {
    let path = '';
    let isDrawing = false;
    for (let x = 0; x <= WIDTH; x += STEP) {
      const bar = Math.min((x / WIDTH) * total, total - 0.001);
      const isGap = gaps.some(({ from, to }) => bar > from && bar < to);
      if (!isGap) path += `${isDrawing ? 'L' : 'M'}${x} ${((1 - heightAt(bar) / CURVE_TOP) * HEIGHT).toFixed(1)}`;
      isDrawing = !isGap;
    }
    return path;
  }

  function createTower({ bars, tracks }) {
    const tower = createElement('song-tower');
    tower.style.flexGrow = bars;
    tower.append(...TRACK_NAMES.filter((name) => tracks.includes(name)).map((name) => {
      const layer = document.createElement('i');
      layer.style.height = `${(TRACKS[name].weight / CURVE_TOP) * 100}%`;
      layer.style.background = TRACKS[name].color;
      return layer;
    }));
    return tower;
  }

  /**
   * Füllt einen Behälter mit der Zeichnung.
   * @param {{ hasNames?: boolean }} options
   * @returns {{ draw(sections), setPosition(share: number | null) }} `share` ist die Stelle im Song von 0 bis 1
   */
  function createSongChart(container, { hasNames = true } = {}) {
    const towers = createElement('song-towers');
    const names = createElement('song-names');
    const head = createElement('song-head');
    const svg = document.createElementNS(SVG, 'svg');
    const rail = document.createElementNS(SVG, 'path');
    svg.setAttribute('viewBox', `0 0 ${WIDTH} ${HEIGHT}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.append(rail);
    head.hidden = true;
    const sky = createElement('song-sky');
    sky.append(towers, svg, head);
    container.classList.add('song-chart');
    container.setAttribute('role', 'img');
    container.append(sky);
    if (hasNames) container.append(names);

    function draw(sections) {
      towers.replaceChildren(...sections.map(createTower));
      rail.setAttribute('d', railPath(createEnergyCurve(sections)));
      names.replaceChildren(...sections.map(({ type, bars }) => {
        const name = createElement('song-name', 'span');
        name.style.flexGrow = bars;
        name.textContent = SECTIONS[type].short ?? SECTIONS[type].label;
        return name;
      }));
      container.setAttribute('aria-label', `Energiekurve: ${sections.map(({ type }) => SECTIONS[type].label).join(', ')}`);
    }

    function setPosition(share) {
      head.hidden = share === null;
      if (share !== null) head.style.left = `${share * 100}%`;
    }

    return { draw, setPosition };
  }

  window.Studio.createSongChart = createSongChart;
})();
