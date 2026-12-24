/* Tasten und Regler eines Schritts als gewöhnliche Knöpfe und Schieber. */
(() => {
  'use strict';

  const { djEffects, beatChoices, createChips } = window.Studio;

  const percent = (value) => `${Math.round(value * 100)} %`;
  function describeFilter(value) {
    if (Math.abs(value) < 0.02) return 'aus';
    return `${value < 0 ? 'ohne Höhen' : 'ohne Bass'} ${Math.round(Math.abs(value) * 100)}`;
  }

  const SLIDERS = {
    fader: { label: 'Lautstärke A', min: 0, describe: percent },
    filter: { label: 'Filter A', min: -1, describe: describeFilter },
    amount: { label: 'Stärke', min: 0, describe: percent },
  };
  /** Aufschrift aus und an, Aussehen. */
  const BUTTONS = {
    a: ['A starten', 'A anhalten', 'button is-a'],
    b: ['B starten', 'B anhalten', 'button is-b'],
    retry: ['Noch mal von vorn', null, 'text-button'],
  };
  const effectOf = (name) => djEffects.find((effect) => effect.name === name);

  /** @param {{ onKey(name), onSlide(name, value) }} handlers */
  function createFxControls({ onKey, onSlide }) {
    function addButton(container, name) {
      const effect = effectOf(name);
      const [text, activeText, className] = BUTTONS[name] ?? [effect.label, null, 'chip'];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = className;
      button.textContent = text;
      button.addEventListener('click', () => onKey(name));
      container.append(button);
      return ({ lit }) => {
        if (effect && effect.kind !== 'end') button.setAttribute('aria-pressed', String(lit.has(name)));
        const wanted = activeText && lit.has(name) ? activeText : text;
        if (button.textContent !== wanted) button.textContent = wanted;
      };
    }

    function addSlider(container, name) {
      const { label, min, describe } = SLIDERS[name];
      const row = document.createElement('label');
      row.className = 'slider';
      row.innerHTML = `<span>${label}</span><input type="range" min="${min}" max="1" step="0.01"><output></output>`;
      const [, input, output] = row.children;
      input.addEventListener('input', () => onSlide(name, input.valueAsNumber));
      container.append(row);
      return ({ values }) => {
        const text = describe(values[name]);
        if (Math.abs(input.valueAsNumber - values[name]) > 0.005) input.value = values[name];
        if (output.textContent === text) return;
        output.textContent = text;
        input.setAttribute('aria-valuetext', text);
      };
    }

    function addLengths(container) {
      const group = document.createElement('div');
      group.className = 'choices lengths';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', 'Länge');
      const chips = createChips(group, beatChoices, ({ name }) => onKey(name));
      container.append(group);
      return ({ lit }) => chips.forEach(({ name, chip }) => chip.setAttribute('aria-pressed', String(lit.has(name))));
    }

    function add(container, name) {
      if (name === 'beats') return addLengths(container);
      return SLIDERS[name] ? addSlider(container, name) : addButton(container, name);
    }

    return function build(step, container) {
      const updates = step.controls.map((name) => add(container, name));
      return (view) => updates.forEach((update) => update(view));
    };
  }

  window.Studio.createFxControls = createFxControls;
})();
