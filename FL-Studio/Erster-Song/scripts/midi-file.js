/* Schreibt Noten als MIDI-Datei mit einer Spur, damit FL Studio sie in die Piano Roll laden kann. */
(() => {
  'use strict';

  const TICKS_PER_BEAT = 96;
  const TICKS_PER_STEP = TICKS_PER_BEAT / 4;
  const VELOCITY = 100;
  const NOTE_ON = 0x90;
  const NOTE_OFF = 0x80;

  const letters = (text) => [...text].map((letter) => letter.charCodeAt(0));
  const bytes = (value, count) => Array.from({ length: count }, (_, index) => (value >> (8 * (count - 1 - index))) & 0xff);

  /** Zeitabstände stehen in Siebenergruppen, alle außer der letzten mit gesetztem oberstem Bit. */
  function variableLength(value) {
    const groups = [value & 0x7f];
    for (let rest = value >> 7; rest > 0; rest >>= 7) groups.unshift((rest & 0x7f) | 0x80);
    return groups;
  }

  const chunk = (name, content) => [...letters(name), ...bytes(content.length, 4), ...content];

  /**
   * @param {{ start, length, note }[]} notes Zeiten in Sechzehnteln
   * @param {number} tempo Schläge pro Minute
   * @param {number} steps Länge des Stücks, damit es sauber in eine Schleife passt
   */
  function toMidiFile(notes, tempo, steps) {
    const events = notes.flatMap(({ start, length, note }) => [
      { tick: start * TICKS_PER_STEP, isOn: true, data: [NOTE_ON, note, VELOCITY] },
      { tick: (start + length) * TICKS_PER_STEP, isOn: false, data: [NOTE_OFF, note, 0] },
    ]).sort((a, b) => a.tick - b.tick || a.isOn - b.isOn); // Erst loslassen, sonst verschluckt sich ein wiederholter Ton.

    let now = 0;
    const track = [0, 0xff, 0x51, 3, ...bytes(Math.round(60_000_000 / tempo), 3)];
    events.forEach(({ tick, data }) => {
      track.push(...variableLength(tick - now), ...data);
      now = tick;
    });
    track.push(...variableLength(steps * TICKS_PER_STEP - now), 0xff, 0x2f, 0);

    const header = [...bytes(0, 2), ...bytes(1, 2), ...bytes(TICKS_PER_BEAT, 2)];
    return new Blob([new Uint8Array([...chunk('MThd', header), ...chunk('MTrk', track)])], { type: 'audio/midi' });
  }

  window.Studio.toMidiFile = toMidiFile;
})();
