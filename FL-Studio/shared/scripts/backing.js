/* Einfache Begleitung für berechnete Hörbeispiele: Bassdrum und weiche Akkordtöne. */
(() => {
  'use strict';

  const { filter, gain } = window.Studio.singer;

  function kick(context, destination, time) {
    const envelope = gain(context, 0, destination);
    envelope.gain.setValueAtTime(0.9, time);
    envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
    const drum = context.createOscillator();
    drum.frequency.setValueAtTime(140, time);
    drum.frequency.exponentialRampToValueAtTime(45, time + 0.1);
    drum.connect(envelope);
    drum.start(time);
    drum.stop(time + 0.3);
  }

  function pad(context, destination, frequency, start, end) {
    const envelope = gain(context, 0, destination);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(0.1, start + 0.06);
    envelope.gain.setValueAtTime(0.1, end - 0.3);
    envelope.gain.linearRampToValueAtTime(0, end);
    const tone = context.createOscillator();
    tone.type = 'triangle';
    tone.frequency.value = frequency;
    tone.connect(filter(context, 'lowpass', 900, 0.7, envelope));
    tone.start(start);
    tone.stop(end);
  }

  window.Studio.backing = { kick, pad };
})();
