/* Die Bedienelemente eines Schritts als gewöhnliche Knöpfe und Schieber. */
(() => {
  'use strict';

  const percent = (value) => `${Math.round(value * 100)} %`;
  const describeBass = (value) => (value <= -0.98 ? 'weg' : (value >= -0.02 ? 'voll' : percent(1 + value)));

  const SLIDERS = {
    faderA: { deck: 'a', control: 'fader', label: 'Lautstärke A', min: 0, max: 1, describe: percent },
    lowA: { deck: 'a', control: 'low', label: 'Bass A', min: -1, max: 0, describe: describeBass },
    faderB: { deck: 'b', control: 'fader', label: 'Lautstärke B', min: 0, max: 1, describe: percent },
    lowB: { deck: 'b', control: 'low', label: 'Bass B', min: -1, max: 0, describe: describeBass },
  };
  /** Aufschrift aus und an, Aussehen. Ohne zweite Aufschrift leuchtet der Knopf nur. */
  const BUTTONS = {
    start: ['Start', 'Anhalten', 'button'],
    a: ['A starten', 'A anhalten', 'button is-a'],
    b: ['B starten', 'B anhalten', 'button is-b'],
    call: ['Jetzt!', null, 'button'],
    ears: ['Kopfhörer', null, 'chip'],
    swap: ['Bass tauschen', null, 'chip'],
    retry: ['Noch mal von vorn', null, 'chip'],
    demo: ['Vormachen lassen', null, 'chip'],
  };
  const TOGGLES = new Set(['ears', 'swap', 'demo']);

  /** @param {{ onKey(name), onControl(deck, control, value) }} handlers */
  function createTripControls({ onKey, onControl }) {
    function addButton(container, name) {
      const [text, activeText, className] = BUTTONS[name];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = className;
      button.textContent = text;
      button.addEventListener('click', () => onKey(name));
      container.append(button);
      return ({ lit }) => {
        if (TOGGLES.has(name)) button.setAttribute('aria-pressed', String(lit.has(name)));
        const wanted = activeText && lit.has(name) ? activeText : text;
        if (button.textContent !== wanted) button.textContent = wanted;
      };
    }

    function addSlider(container, { deck, control, label, min, max, describe }) {
      const row = document.createElement('label');
      row.className = 'slider';
      row.innerHTML = `<span>${label}</span><input type="range" min="${min}" max="${max}" step="0.01"><output></output>`;
      const [, input, output] = row.children;
      input.addEventListener('input', () => onControl(deck, control, input.valueAsNumber));
      container.append(row);
      return ({ scene }) => {
        const value = scene[deck][control];
        const text = describe(value);
        if (Math.abs(input.valueAsNumber - value) > 0.005) input.value = value;
        if (output.textContent === text) return;
        output.textContent = text;
        input.setAttribute('aria-valuetext', text);
      };
    }

    return function build(step, container) {
      const updates = step.controls.map((name) => (SLIDERS[name] ? addSlider(container, SLIDERS[name]) : addButton(container, name)));
      return (view) => updates.forEach((update) => update(view));
    };
  }

  window.Studio.createTripControls = createTripControls;
})();
