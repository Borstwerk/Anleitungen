/* Klaviatur zum Entdecken: zwei Tasten ergeben einen Abstand, drei einen Akkord, sieben eine Tonleiter. */
(() => {
  'use strict';

  const { theory, createKeyboard, createChips } = window.Studio;
  const { scales, triads, pitchOf, nameOf, describeInterval } = theory;
  const element = (id) => document.getElementById(id);

  const LOWEST = 60;
  const OCTAVES = 2;

  function labelKey(note, scale) {
    const { english, german, isDifferent } = nameOf(note);
    const isInKey = scale.pitches.includes(pitchOf(note));
    return {
      text: english,
      label: isDifferent ? `${english}, deutsch ${german}` : english,
      isInKey, isRoot: pitchOf(note) === scale.root,
    };
  }

  /** @param {(notes: number[]) => void} onSound */
  function createNoteLab(onSound) {
    let previous = null;
    const keyboard = createKeyboard(element('keyboard'), { lowest: LOWEST, octaves: OCTAVES, onPress: pressKey });
    const scaleChips = createChips(element('scales'), scales, showScale);
    const triadChips = createChips(element('triads'), Object.entries(triads).map(([quality, triad]) => ({ quality, ...triad })), showTriad);

    function pressKey(note) {
      onSound([note]);
      keyboard.hold(new Map([...(previous === null ? [] : [[previous, 'bass']]), [note, 'melody']]));
      element('interval').textContent = previous === null ? 'Und jetzt eine zweite Taste.' : describeInterval(previous, note);
      previous = note;
      markTriad(null);
    }

    function showScale(scale) {
      keyboard.setLabels((note) => labelKey(note, scale));
      scaleChips.forEach(({ name, chip }) => chip.setAttribute('aria-pressed', String(name === scale.name)));
      element('scale-text').textContent = scale.text;
    }

    function markTriad(active) {
      triadChips.forEach(({ quality, chip }) => chip.setAttribute('aria-pressed', String(quality === active)));
    }

    function showTriad({ quality, notes, text }) {
      previous = null;
      onSound(notes);
      keyboard.hold(new Map(notes.map((note) => [note, quality])));
      element('interval').textContent = text;
      markTriad(quality);
    }

    showScale(scales[0]);
    markTriad(null);
  }

  window.Studio.createNoteLab = createNoteLab;
})();
