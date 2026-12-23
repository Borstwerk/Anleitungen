/*
 * Das Labor: vier Akkorde und darunter die Melodie auf derselben Zeitachse, wie im Piano Roll.
 * Zeigt nur an und meldet Eingaben, geändert wird der Song in app.js.
 */
(() => {
  'use strict';

  const { harmony, melody: rules, createButtonGrid } = window.Studio;
  const { ROWS, LENGTH, EIGHTHS } = rules;

  const SVG = 'http://www.w3.org/2000/svg';
  const ROLL = { lowest: 34, highest: 76, barHeight: 1.7 }; // Tonhöhen und Balkendicke in Halbtönen

  /**
   * @param {{ bars, roll, melody, check }} parts Behälter im HTML
   * @param {{ onChord: (bar, degree) => void, onNote: (eighth, row) => void }} handlers
   */
  function createLab({ bars, roll, melody, check }, { onChord, onNote }) {
    const selects = Array.from({ length: LENGTH / EIGHTHS }, (_, bar) => buildBar(bar));
    const rows = Array.from({ length: ROWS }, (_, index) => buildRow(ROWS - 1 - index));
    const { cells, markColumn } = createButtonGrid(
      rows.map(({ steps }) => steps), LENGTH, (line, eighth) => onNote(eighth, rowOf(line)));

    /** Oben im Raster liegt der höchste Ton. */
    function rowOf(line) {
      return ROWS - 1 - line;
    }

    function buildBar(bar) {
      const label = document.createElement('label');
      label.className = 'bar';
      const select = document.createElement('select');
      select.addEventListener('change', () => onChord(bar, Number(select.value)));
      label.append(`Takt ${bar + 1}`, select);
      bars.append(label);
      return select;
    }

    function buildRow(row) {
      const line = document.createElement('div');
      line.className = 'melody-row';
      const label = document.createElement('span');
      label.className = 'melody-label';
      const steps = document.createElement('div');
      steps.className = 'melody-steps';
      steps.setAttribute('role', 'group');
      line.append(label, steps);
      melody.append(line);
      return { row, label, steps };
    }

    /* ---------- Anzeige ---------- */

    function renderBars(key, chords) {
      selects.forEach((select, bar) => {
        select.replaceChildren(...key.chords.map(({ numeral, symbol }, degree) => new Option(`${numeral} · ${symbol}`, degree)));
        select.value = chords[bar].degree;
        select.parentElement.dataset.quality = chords[bar].quality;
      });
    }

    function renderRoll(notes) {
      const height = ROLL.highest - ROLL.lowest;
      roll.setAttribute('viewBox', `0 0 ${LENGTH} ${height}`);
      roll.replaceChildren(...notes.filter(({ track }) => track !== 'melody').map(({ track, note, start, length, quality }) => {
        const bar = document.createElementNS(SVG, 'rect');
        Object.entries({ x: start + 0.05, y: ROLL.highest - note - ROLL.barHeight / 2, width: length, height: ROLL.barHeight })
          .forEach(([name, value]) => bar.setAttribute(name, value));
        bar.dataset.quality = track === 'bass' ? 'bass' : quality;
        return bar;
      }));
    }

    function renderMelody(key, chords, notes) {
      rows.forEach(({ row, label, steps }, line) => {
        const name = rules.nameOf(key, row) + (row >= key.degrees.length ? ' hoch' : '');
        label.textContent = rules.nameOf(key, row);
        steps.setAttribute('aria-label', name);
        cells[line].forEach((cell, eighth) => {
          const chord = chords[rules.barOf(eighth)];
          const isChordTone = rules.isChordTone(chord, row);
          const isOn = notes[eighth] === row;
          cell.dataset.quality = isChordTone ? chord.quality : '';
          cell.classList.toggle('is-on', isOn);
          cell.classList.toggle('is-floating', isOn && rules.isStrong(eighth) && !isChordTone);
          cell.setAttribute('aria-pressed', String(isOn));
          cell.setAttribute('aria-label', `Takt ${rules.barOf(eighth) + 1}, Achtel ${(eighth % EIGHTHS) + 1}, ${name}${isChordTone ? ', Akkordton' : ''}`);
        });
      });
    }

    function renderCheck(chords, notes) {
      const results = rules.judge(chords, notes);
      check.replaceChildren(...(results ?? [{ isMet: false, text: 'Setz mindestens vier Töne, dann prüft das Labor mit.' }]).map(({ isMet, text }) => {
        const item = document.createElement('li');
        item.className = isMet ? 'is-met' : '';
        const state = document.createElement('span');
        state.className = 'visually-hidden';
        state.textContent = isMet ? 'Erfüllt: ' : 'Offen: ';
        item.append(state, text);
        return item;
      }));
    }

    function render({ key, chords, roll: notes, melody: line }) {
      renderBars(key, chords);
      renderRoll(notes);
      renderMelody(key, chords, line);
      renderCheck(chords, line);
    }

    return { render, setEighth: markColumn };
  }

  /** Satz über die Wege der Stimmen, für den Vergleich von Grundstellung und Umkehrungen. */
  function describeTravel(chords, voicing) {
    const [root, near] = ['root', 'near'].map((kind) => harmony.travel(harmony.voice(chords, kind)));
    return voicing === 'near'
      ? `Von Akkord zu Akkord wandern die drei Stimmen zusammen ${near} Halbtöne. In Grundstellung wären es ${root}.`
      : `Von Akkord zu Akkord springen die drei Stimmen zusammen ${root} Halbtöne. Mit Umkehrungen wären es ${near}.`;
  }

  Object.assign(window.Studio, { createLab, describeTravel });
})();
