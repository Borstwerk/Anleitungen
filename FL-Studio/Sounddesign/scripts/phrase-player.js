/* Spielt Phrasen: rechnet Töne in Schlägen in geordnete Anschläge um und plant sie auf dem Taktgeber. */
(() => {
  'use strict';

  const STEPS_PER_BEAT = 4;
  const PHRASE_STEPS = 8 * STEPS_PER_BEAT;
  const LAST_MOMENT = 0.02; // Was am Ende der Phrase aufhört, endet knapp davor, damit die Wiederholung neu anschlägt.

  /** @param {number[][]} notes [Halbtöne über dem Grundton, Beginn, Länge] in Schlägen */
  function eventsOf(notes, base) {
    return notes.flatMap(([semitones, start, length]) => [
      { at: start, isOn: true, note: base + semitones },
      { at: start + length, isOn: false, note: base + semitones },
    ]).sort((a, b) => a.at - b.at || Number(a.isOn) - Number(b.isOn));
  }

  const baseOf = ({ octave }) => 12 * (octave + 1);

  function send(engine, { isOn, note }, time) {
    if (isOn) engine.noteOn(note, time); else engine.noteOff(note, time);
  }

  /** Für den Taktgeber: spielt, was in diesen Sechzehntel-Schritt fällt. */
  function planPhraseStep(engine, notes, patch, { position, time, duration }) {
    const step = position % PHRASE_STEPS;
    eventsOf(notes, baseOf(patch)).forEach((event) => {
      const at = Math.min(event.at * STEPS_PER_BEAT, PHRASE_STEPS - LAST_MOMENT);
      if (at >= step && at < step + 1) send(engine, event, time + (at - step) * duration);
    });
  }

  /** Spielt Töne einmal. Gibt die Dauer in Sekunden zurück. */
  function playOnce(engine, notes, patch, begin, secondsPerBeat) {
    const events = eventsOf(notes, baseOf(patch));
    events.forEach((event) => send(engine, event, begin + event.at * secondsPerBeat));
    return events.at(-1).at * secondsPerBeat;
  }

  Object.assign(window.Studio, { planPhraseStep, playOnce, baseOf });
})();
