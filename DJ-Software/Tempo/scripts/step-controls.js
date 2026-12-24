/* Die Bedienelemente eines Schritts als gewöhnliche Knöpfe und Schieber. */
(() => {
  'use strict';

  const FINE = 0.1; // BPM
  const format = (tempo) => `${tempo.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} BPM`;

  /** @param {{ onKey(name), onTempo(tempo), onGuess(isFaster), onNext() }} handlers */
  function createRunControls(pair, handlers) {
    function addButton(container, text, className, onPress) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = className;
      button.textContent = text;
      button.addEventListener('click', onPress);
      container.append(button);
      return button;
    }

    /** Startknopf, dessen Aufschrift dem Zustand folgt. */
    function addStart(container, key, className, [startText, stopText]) {
      const button = addButton(container, startText, className, () => handlers.onKey(key));
      return ({ lit }) => {
        const text = lit.has(key) ? stopText : startText;
        if (button.textContent !== text) button.textContent = text;
      };
    }

    function addTempo(container) {
      const row = document.createElement('label');
      row.className = 'slider';
      row.innerHTML = `<span>Tempo B</span><input type="range" step="${FINE}"><output></output>`;
      const [, input, output] = row.children;
      input.addEventListener('input', () => handlers.onTempo(input.valueAsNumber));
      container.append(row);
      [[-FINE, 'etwas langsamer'], [FINE, 'etwas schneller']].forEach(([change, text]) => {
        addButton(container, text, 'chip', () => handlers.onTempo(pair.tempoOf('b') + change));
      });
      return ({ isBlind }) => {
        const [min, max] = pair.range;
        const tempo = pair.tempoOf('b');
        const text = isBlind ? 'geheim' : format(tempo);
        if (Number(input.max) !== max) Object.assign(input, { min, max });
        if (Math.abs(input.valueAsNumber - tempo) > FINE / 2) input.value = tempo;
        if (output.textContent === text) return;
        output.textContent = text;
        input.setAttribute('aria-valuetext', text);
      };
    }

    const add = {
      start: (container) => addStart(container, 'start', 'button', ['Start', 'Anhalten']),
      startA: (container) => addStart(container, 'startA', 'button is-a', ['A starten', 'A anhalten']),
      startB: (container) => addStart(container, 'startB', 'button is-b', ['B starten', 'B anhalten']),
      tempo: addTempo,
      push(container) {
        addButton(container, '‹‹ B bremsen', 'chip', () => handlers.onKey('slower'));
        addButton(container, 'B anschieben ››', 'chip', () => handlers.onKey('faster'));
      },
      guess(container) {
        addButton(container, 'B ist langsamer', 'chip', () => handlers.onGuess(false));
        addButton(container, 'B ist schneller', 'chip', () => handlers.onGuess(true));
      },
      sync(container) {
        const button = addButton(container, 'Sync', 'chip', () => handlers.onKey('sync'));
        return ({ lit }) => button.setAttribute('aria-pressed', String(lit.has('sync')));
      },
      next: (container) => { addButton(container, 'Neues Paar', 'chip', handlers.onNext); },
    };

    return function build(step, container) {
      const updates = step.controls.map((name) => add[name](container)).filter(Boolean);
      return (view) => updates.forEach((update) => update(view));
    };
  }

  window.Studio.createRunControls = createRunControls;
})();
