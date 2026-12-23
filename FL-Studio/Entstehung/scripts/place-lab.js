/* Labor „Ein Wert, Bild und Klang“: Eine Figur auf einer Fläche bestimmt, wo und wie laut der Song spielt. */
(() => {
  'use strict';

  const ARROWS = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  /** Diese Funktion steht wörtlich auf der Seite. Sie setzt Bild und Klang aus denselben zwei Zahlen. */
  function placeFigure({ side, nearness }, figure, sound) {
    figure.style.left = `${50 + side * 50}%`;
    figure.style.top = `${nearness * 100}%`;
    figure.style.scale = 0.6 + nearness * 0.6;

    if (!sound) return; // Noch läuft kein Ton.
    sound.panner.pan.value = side;
    sound.volume.gain.value = 0.1 + nearness * 0.9;
  }

  /**
   * @param {{ floor: HTMLElement, figure: HTMLElement, code: HTMLElement, values: HTMLElement, getSound: () => object | null }} options
   */
  function createPlaceLab({ floor, figure, code, values, getSound }) {
    let place = { side: 0, nearness: 1 };
    code.textContent = placeFigure.toString().replace(/\r/g, '').replace(/^ {2}/gm, '');

    const format = (value) => value.toFixed(2).replace('-', '−').replace('.', ',');

    function describe({ side, nearness }) {
      const where = Math.abs(side) < 0.12 ? 'Mitte' : (side < 0 ? 'links' : 'rechts');
      return `${where}, ${nearness > 0.66 ? 'laut' : (nearness > 0.33 ? 'halblaut' : 'leise')}`;
    }

    function apply() {
      placeFigure(place, figure, getSound());
      values.innerHTML = `side <b>${format(place.side)}</b> nearness <b>${format(place.nearness)}</b>`;
      figure.setAttribute('aria-label', `Figur verschieben: ${describe(place)}`);
    }

    function moveTo(side, nearness) {
      place = { side: clamp(side, -1, 1), nearness: clamp(nearness, 0, 1) };
      apply();
    }

    function follow({ clientX, clientY }) {
      const { left, top, width, height } = floor.getBoundingClientRect();
      moveTo(((clientX - left) / width) * 2 - 1, (clientY - top) / height);
    }

    floor.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      floor.setPointerCapture(event.pointerId);
      follow(event);
    });
    floor.addEventListener('pointermove', (event) => { if (floor.hasPointerCapture(event.pointerId)) follow(event); });
    figure.addEventListener('keydown', (event) => {
      const step = ARROWS[event.key];
      if (!step) return;
      event.preventDefault();
      moveTo(place.side + step[0], place.nearness + step[1]);
    });

    apply();
    return { apply, moveTo, get place() { return place; } };
  }

  window.Studio.createPlaceLab = createPlaceLab;
})();
