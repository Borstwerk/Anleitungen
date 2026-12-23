/* Alle Regler des Klangwerks als HTML, in der Reihenfolge des Signalwegs und mit dem Ort in FL Studio. */
(() => {
  'use strict';

  const { Studio } = window;
  const { PARAMETERS, OSCILLATOR_PARAMETERS, CHOICES, toPosition, fromPosition } = Studio.parameters;

  const SLIDER_STEPS = 1000;

  const ROWS = [
    { title: 'Filter', place: 'Mod X und Mod Y', about: 'Der Cutoff ist die Grenze: Beim Tiefpass wird alles darüber leiser. Resonanz hebt den Bereich an der Grenze an, bis es pfeift.', choices: ['filterType'], sliders: ['cutoff', 'resonance'] },
    { title: 'Lautstärke', place: 'Volume', about: 'Attack: wie schnell der Ton da ist. Decay: wie schnell er danach abfällt. Sustain: wie laut er bleibt, solange du hältst. Release: wie lange er nachklingt.', sliders: ['attack', 'decay', 'sustain', 'release'] },
    { title: 'Filter-Hüllkurve', place: 'Mod X', about: 'Öffnet das Filter am Anfang jeder Note und schließt es wieder. Daraus entstehen Pluck und Brass.', sliders: ['filterAmount', 'filterAttack', 'filterDecay'] },
    { title: 'Tonhöhen-Hüllkurve', place: 'Pitch', about: 'Die Note beginnt höher und fällt auf ihren Ton. Macht den Klick von Kicks und 808s.', sliders: ['pitchAmount', 'pitchDecay'] },
    { title: 'LFO', place: 'Reiter des Ziels', about: 'Eine langsame Schwingung, die einen Regler für dich hin und her dreht.', choices: ['lfoTarget', 'lfoWave'], sliders: ['lfoRate', 'lfoDepth'] },
    { title: 'Spielweise', place: 'Misc, Polyphony', about: 'Mono spielt nur einen Ton zugleich. Mit Glide gleiten überlappende Töne ineinander.', choices: ['isMono'], sliders: ['glide'] },
  ];
  const CHOICE_LABELS = { filterType: 'Typ', lfoTarget: 'Ziel', lfoWave: 'Form', isMono: 'Stimmen' };
  const OPTIONS = { ...CHOICES, isMono: { false: 'mehrstimmig', true: 'Mono' } };

  function node(tag, properties = {}, ...children) {
    const created = Object.assign(document.createElement(tag), properties);
    created.append(...children);
    return created;
  }

  /** @param {(changes: object) => void} onChange bekommt nur, was sich am Patch ändert */
  function createPatchEditor(container, onChange) {
    const fields = []; // Funktionen, die ihre Anzeige an einen Patch anpassen
    let patch = null;

    function createSlider(definition, read, write, name = definition.label) {
      const input = node('input', { type: 'range', min: 0, max: SLIDER_STEPS });
      const output = node('output');
      const field = node('label', { className: 'knob-field' }, node('span', { textContent: definition.label }), output, input);
      input.setAttribute('aria-label', name);
      input.addEventListener('input', () => write(fromPosition(definition, input.value / SLIDER_STEPS)));
      fields.push(() => {
        const value = read(patch);
        // Den Regler unter dem Finger nicht verschieben, sonst rastet er beim Ziehen zurück.
        if (document.activeElement !== input || fromPosition(definition, input.value / SLIDER_STEPS) !== value) {
          input.value = Math.round(toPosition(definition, value) * SLIDER_STEPS);
        }
        output.textContent = definition.format(value);
        input.setAttribute('aria-valuetext', definition.format(value));
      });
      return field;
    }

    function createChoice(name) {
      const select = node('select', {}, ...Object.entries(OPTIONS[name]).map(([value, textContent]) => node('option', { value, textContent })));
      select.addEventListener('change', () => onChange({ [name]: name === 'isMono' ? select.value === 'true' : select.value }));
      fields.push(() => { select.value = String(patch[name]); });
      return node('label', { className: 'field' }, CHOICE_LABELS[name], select);
    }

    /* ---------- Oszillatoren ---------- */

    function changeOscillator(index, changes) {
      onChange({ oscillators: patch.oscillators.map((current, i) => (i === index ? { ...current, ...changes } : current)) });
    }

    function createWaveSwitch(index) {
      const options = Object.entries(CHOICES.wave).map(([wave, label]) => {
        const input = node('input', { type: 'radio', name: `wave-${index}`, value: wave });
        input.setAttribute('aria-label', label);
        input.addEventListener('change', () => changeOscillator(index, { wave }));
        fields.push(() => { input.checked = patch.oscillators[index].wave === wave; });
        const picture = node('span', { title: label });
        picture.innerHTML = `<svg viewBox="0 0 40 22" aria-hidden="true"><path d="${Studio.wavePath(wave, 40, 22)}"/></svg>`;
        return node('label', {}, input, picture);
      });
      const legend = node('legend', { className: 'visually-hidden', textContent: `Wellenform von Oszillator ${index + 1}` });
      return node('fieldset', { className: 'switch wave-switch' }, legend, ...options);
    }

    function createOscillator(index) {
      const names = index ? ['mix', 'coarse', 'fine'] : ['coarse', 'fine'];
      const sliders = names.map((name) => createSlider(
        OSCILLATOR_PARAMETERS[name],
        ({ oscillators }) => oscillators[index][name],
        (value) => changeOscillator(index, { [name]: value }),
        `${OSCILLATOR_PARAMETERS[name].label}, Oszillator ${index + 1}`,
      ));
      const block = node('div', { className: 'oscillator' }, node('h4', { textContent: `Oszillator ${index + 1}` }), createWaveSwitch(index), ...sliders);
      block.dataset.oscillator = index + 1;
      fields.push(() => block.classList.toggle('is-silent', index > 0 && patch.oscillators[index].mix === 0));
      return block;
    }

    /* ---------- Aufbau ---------- */

    function createRow({ title, place, about, choices = [], sliders = [] }) {
      const heading = node('div', {}, node('h3', { textContent: title }), node('p', { className: 'place', textContent: `In FL: ${place}` }), node('p', { textContent: about }));
      const controls = node('div', { className: 'row-fields' }, ...choices.map(createChoice), ...sliders.map((name) => createSlider(
        PARAMETERS[name], (current) => current[name], (value) => onChange({ [name]: value }), `${PARAMETERS[name].label}, ${title}`)));
      return node('li', {}, heading, controls);
    }

    const oscillators = node('li', { className: 'oscillator-row' },
      node('div', {}, node('h3', { textContent: 'Oszillatoren' }), node('p', { className: 'place', textContent: 'In FL: 3x Osc' }),
        node('p', { textContent: 'Drei Wellen übereinander. Mix Level bestimmt den Anteil, Coarse verstimmt in Halbtönen, Fine in Hundertsteln davon.' })),
      node('div', { className: 'oscillators' }, ...[0, 1, 2].map(createOscillator)));
    container.append(oscillators, ...ROWS.map(createRow));

    return {
      render(next) {
        patch = next;
        fields.forEach((show) => show());
      },
    };
  }

  Studio.createPatchEditor = createPatchEditor;
})();
