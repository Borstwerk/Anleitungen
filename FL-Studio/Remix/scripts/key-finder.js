/* Tonart nach Gehör: Wer passende Töne sammelt, behält am Ende eine Tonart übrig. */
(() => {
  'use strict';

  const { NOTES, sungNotes, keysWith } = window.Studio.remixRules;
  const SOLUTION = 9; // Der Gesang der Seite steht in a-Moll.

  /**
   * @param {{ startNotes: number[], onTone: (note: number) => void, onChange: (notes: number[]) => void }} options
   */
  function createKeyFinder({ startNotes, onTone, onChange }) {
    let notes = startNotes;
    const { gates, center } = window.Studio.createNoteRing(document.getElementById('finder-ring'), toggle);
    const element = (id) => document.getElementById(id);

    function toggle(note) {
      const isNew = !notes.includes(note);
      notes = isNew ? [...notes, note] : notes.filter((entry) => entry !== note);
      if (isNew) onTone(note);
      onChange(notes);
      render();
    }

    function describe(keys) {
      if (!notes.length) return 'Noch kein Ton gewählt.';
      if (!keys.length) return 'Keine Tonart passt.';
      return keys.length === 1 ? 'Gefunden.' : `Noch ${keys.length} Paare möglich.`;
    }

    function giveTip(keys) {
      if (!notes.length) return 'Fang mit dem letzten Ton der Melodie an.';
      if (!keys.length) return 'Keine Dur- oder Molltonleiter enthält alle diese Töne. Vermutlich ist einer falsch gehört.';
      if (keys.length > 1) return 'Nimm einen weiteren Ton dazu.';
      const isSolved = keys[0].root === SOLUTION && sungNotes.every((note) => notes.includes(note));
      return isSolved ? 'Alle sechs Töne unseres Gesangs. Er kommt auf A zur Ruhe, also ist es a-Moll.' : 'Beide Namen meinen dieselben sieben Töne.';
    }

    function render() {
      const keys = notes.length ? keysWith(notes) : [];
      gates.forEach((gate, note) => {
        gate.setAttribute('aria-pressed', String(notes.includes(note)));
        gate.classList.toggle('is-possible', notes.length > 0 && !notes.includes(note) && keysWith([...notes, note]).length > 0);
      });
      center.textContent = notes.length ? NOTES.filter((_, note) => notes.includes(note)).join(' ') : '?';
      element('finder-count').textContent = describe(keys);
      element('finder-tip').textContent = giveTip(keys);
      element('found-keys').replaceChildren(...keys.map(({ label }) => {
        const row = document.createElement('li');
        row.textContent = label;
        return row;
      }));
    }

    element('clear-notes').addEventListener('click', () => {
      notes = [];
      onChange(notes);
      render();
    });
    render();
  }

  window.Studio.createKeyFinder = createKeyFinder;
})();
