/* Was die Nadel selbst macht: ein dumpfer Tupfer beim Aufsetzen und leises Knistern, solange sie in der Rille liegt. */
(() => {
  'use strict';

  const { renderPiece, RENDER_RATE, toAudioBuffer } = window.Studio;

  const CRACKLE = { seconds: 3, empty: 3, music: 1, glide: 0.08 };
  const THUMP = { from: 95, to: 38, level: 0.5, time: 0.13 };

  const renderCrackle = () => renderPiece(
    { tempo: 120, length: CRACKLE.seconds * RENDER_RATE, tail: 0 },
    (synth) => synth.play('crackle', { time: 0, duration: CRACKLE.seconds, velocity: 1 }),
  );

  function createNeedleSound(context, destination, crackle) {
    const level = context.createGain();
    level.gain.value = 0;
    const source = context.createBufferSource();
    source.buffer = toAudioBuffer(context, crackle, RENDER_RATE);
    source.loop = true;
    source.connect(level).connect(destination);
    source.start();

    const setCrackle = (value) => level.gain.setTargetAtTime(value, context.currentTime, CRACKLE.glide);

    return {
      /** @param {boolean} isEmpty In einer leeren Rille gibt es sonst nichts zu hören, deshalb knistert es dort lauter. */
      drop(isEmpty) {
        const time = context.currentTime;
        const thump = context.createOscillator();
        const envelope = context.createGain();
        thump.frequency.setValueAtTime(THUMP.from, time);
        thump.frequency.exponentialRampToValueAtTime(THUMP.to, time + THUMP.time);
        envelope.gain.setValueAtTime(THUMP.level, time);
        envelope.gain.exponentialRampToValueAtTime(0.001, time + THUMP.time);
        thump.connect(envelope).connect(destination);
        thump.start(time);
        thump.stop(time + THUMP.time);
        setCrackle(isEmpty ? CRACKLE.empty : CRACKLE.music);
      },
      lift: () => setCrackle(0),
    };
  }

  Object.assign(window.Studio, { renderCrackle, createNeedleSound });
})();
