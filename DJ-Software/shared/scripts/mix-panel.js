/* Die Regler des Pults als gewöhnliche Schieber, für Tastatur, Touch und die flache Ansicht. */
(() => {
  'use strict';

  const percent = (value) => `${Math.round(value * 100)} %`;
  const signed = (value, digits = 0) => `${value > 0 ? '+' : ''}${value.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
  const describeEq = (value) => (value <= -0.98 ? 'weg' : signed(Math.round(value * 100)));

  function describeFilter(value) {
    if (Math.abs(value) < 0.02) return 'aus';
    return `${value < 0 ? 'dumpf' : 'dünn'} ${Math.round(Math.abs(value) * 100)}`;
  }

  function describeCross(value) {
    if (Math.abs(value) < 0.02) return 'Mitte';
    return `${value < 0 ? 'A' : 'B'} ${Math.round(Math.abs(value) * 100)}`;
  }

  const CONTROLS = [
    { name: 'fader', label: 'Lautstärke', min: 0, describe: percent },
    { name: 'high', label: 'Höhen', min: -1, describe: describeEq },
    { name: 'mid', label: 'Mitten', min: -1, describe: describeEq },
    { name: 'low', label: 'Tiefen', min: -1, describe: describeEq },
    { name: 'filter', label: 'Filter', min: -1, describe: describeFilter },
    { name: 'pitch', label: 'Tempo', min: -1, describe: (_, tempo) => `${tempo.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} BPM` },
    { name: 'cross', label: 'Crossfader', min: -1, describe: describeCross },
  ];

  /**
   * @param {string | null} deck `null` beim Crossfader
   * @param {string} name Regler aus der Liste oben
   * @param {(deck: string | null, control: string, value: number) => void} onChange
   * @param {boolean} namesDeck schreibt das Deck dazu, wenn Schieber beider Decks gemischt stehen
   */
  function createMixSlider(container, deck, name, onChange, namesDeck = false) {
    const control = CONTROLS.find((entry) => entry.name === name);
    const row = document.createElement('label');
    row.className = 'slider';
    row.innerHTML = `<span>${control.label}${namesDeck && deck ? ` ${deck.toUpperCase()}` : ''}</span><input type="range" min="${control.min}" max="1" step="0.01"><output></output>`;
    const [, input, output] = row.children;
    input.addEventListener('input', () => onChange(deck, name, input.valueAsNumber));
    // Ein Doppelklick stellt wie bei vielen DJ-Programmen auf die Grundstellung.
    input.addEventListener('dblclick', () => onChange(deck, name, name === 'fader' ? 1 : 0));
    container.append(row);

    /** @param {object} scene Reglerstände, @param {Record<string, number>} tempos laufende Tempi */
    function show(scene, tempos) {
      const value = deck ? scene[deck][name] : scene[name];
      const text = control.describe(value, tempos[deck]);
      if (output.textContent === text && Math.abs(input.valueAsNumber - value) < 0.005) return;
      input.value = value;
      input.setAttribute('aria-valuetext', text);
      output.textContent = text;
    }

    return { show };
  }

  window.Studio.createMixSlider = createMixSlider;
})();
