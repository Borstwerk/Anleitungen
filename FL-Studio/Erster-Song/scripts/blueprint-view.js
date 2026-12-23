/* Zeichnet den Bauplan des gewählten Stils und füllt seine Werte in alle Texte mit `data-plan` ein. */
(() => {
  'use strict';

  const { blueprints, toMidiFile } = window.Studio;
  const { tracks, drumLabels, noteName, listNotes, LOOP_STEPS, STEPS_PER_BAR } = blueprints;
  const element = (id) => document.getElementById(id);

  const LANES = [['chords', 'melody'], ['bass']]; // Der Bass liegt so tief, dass eine gemeinsame Zeichnung fast nur Lücke wäre.
  const colorOf = (name) => tracks.find((track) => track.name === name).color;
  const count = (steps) => steps.map((step) => step + 1).join(', ');
  const spell = (notes) => notes.map(noteName).join(' ');

  const texts = {
    tempo: ({ tempo }) => tempo,
    key: ({ key }) => key,
    root: ({ root }) => root,
    scale: ({ scale }) => scale,
    fiveNotes: ({ fiveNotes }) => fiveNotes,
    chordNames: ({ chords }) => chords.map(({ name }) => name).join(', '),
    chordNotes: ({ chords }) => chords.map(({ name, notes }) => `${name} (${spell(notes)})`).join(', '),
    bassNotes: ({ bass }) => bass.map(noteName).join(', '),
    beat: ({ beat }) => Object.entries(beat).map(([drum, steps]) => `${drumLabels[drum]}: ${count(steps)}`).join('. '),
    chordSound: ({ instruments }) => instruments.chords,
    melodySound: ({ instruments }) => instruments.melody,
  };

  /** Zwei Ausschnitte der Piano Roll übereinander. Höhe und Breite streckt das Stylesheet. */
  function drawRoll(style) {
    let rows = 0;
    const lanes = LANES.map((lane) => {
      const notes = lane.flatMap((track) => listNotes(style, track).map((entry) => ({ ...entry, track })));
      const pitches = notes.map(({ note }) => note);
      const top = rows + 1;
      const highest = Math.max(...pitches);
      rows = top + highest - Math.min(...pitches) + 2;
      const blocks = notes.map(({ start, length, note, track }) => (
        `<rect data-track="${track}" x="${start + 0.08}" y="${top + highest - note}" width="${length - 0.16}" height="0.94" rx="0.2" fill="${colorOf(track)}"/>`)).join('');
      return `${blocks}<line x1="0" x2="${LOOP_STEPS}" y1="${rows}" y2="${rows}"/>`;
    }).join('');
    const bars = [1, 2, 3].map((bar) => `<line x1="${bar * STEPS_PER_BAR}" x2="${bar * STEPS_PER_BAR}" y1="0" y2="${rows}"/>`).join('');
    return `<svg viewBox="0 0 ${LOOP_STEPS} ${rows}" preserveAspectRatio="none">${bars}${lanes}</svg>`;
  }

  const drawBeat = ({ beat }) => Object.entries(beat).map(([drum, steps]) => `<tr><th scope="row">${drumLabels[drum]}</th>${
    Array.from({ length: STEPS_PER_BAR }, (_, step) => `<td class="${steps.includes(step) ? 'is-on' : ''}">${steps.includes(step) ? `<span>${step + 1}</span>` : ''}</td>`).join('')}</tr>`).join('');

  function createBlueprintView() {
    let shown = null;

    function download(track) {
      const { label } = tracks.find(({ name }) => name === track);
      const url = URL.createObjectURL(toMidiFile(listNotes(shown, track), shown.tempo, LOOP_STEPS));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${label}-${shown.label}-${shown.tempo}.mid`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    document.querySelectorAll('[data-midi]').forEach((button) => button.addEventListener('click', () => download(button.dataset.midi)));

    return {
      show(style) {
        if (style === shown) return;
        shown = style;
        document.querySelectorAll('[data-plan]').forEach((node) => { node.textContent = texts[node.dataset.plan](style); });
        element('chord-names').innerHTML = style.chords.map(({ name, notes }) => `<li><b>${name}</b>${spell(notes)}</li>`).join('');
        element('roll').innerHTML = `${drawRoll(style)}<i id="roll-head" hidden></i>`;
        element('beat').innerHTML = drawBeat(style);
      },
      /** @param {Set<string> | null} parts hebt die Spuren hervor, die gerade spielen, null zeigt alle gleich */
      highlight(parts) {
        element('roll').querySelectorAll('rect').forEach((note) => note.classList.toggle('is-dim', Boolean(parts) && !parts.has(note.dataset.track)));
        element('beat').classList.toggle('is-dim', Boolean(parts) && !parts.has('drums'));
      },
      /** @param {number | null} place Sechzehntel in den vier Takten */
      mark(place) {
        const head = element('roll-head');
        head.hidden = place === null;
        if (place !== null) head.style.left = `${(place / LOOP_STEPS) * 100}%`;
      },
    };
  }

  window.Studio.createBlueprintView = createBlueprintView;
})();
