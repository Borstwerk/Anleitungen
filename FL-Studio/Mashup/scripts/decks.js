/*
 * Zwei Songs an zwei Kanälen, wie zwei Mixer-Tracks in FL Studio.
 * Je Kanal: Synthesizer und Stimme → Bass-Regler → Hochpass → Lautstärke → Limiter. Hinter dem Hochpass zweigt das Echo ab.
 */
(() => {
  'use strict';

  const { createSynth, songs, playBand, noteAt, playNote, toAudioBuffer, singer } = window.Studio;

  const VOICE = { bus: 'drums', gain: 0.84, reverb: 0.22, delay: 0.08 }; // über den Bus ohne Sidechain
  const SUM_LEVEL = 0.74;
  const LIMITER = { threshold: -6, knee: 3, ratio: 16, attack: 0.003, release: 0.14 };
  const BASS_CUT = { frequency: 210, gain: -40 };
  const THIN = { from: 20, to: 2600 }; // Hertz
  const GLIDE = 0.012;

  function createDecks(context, voices) {
    const limiter = context.createDynamicsCompressor();
    Object.entries(LIMITER).forEach(([name, value]) => { limiter[name].value = value; });
    limiter.connect(context.destination);
    const sum = context.createGain();
    sum.gain.value = SUM_LEVEL;
    sum.connect(limiter);
    const echo = createEcho(context, sum);

    function createDeck(name) {
      const song = songs[name];
      const bass = context.createBiquadFilter();
      Object.assign(bass, { type: 'lowshelf' });
      bass.frequency.value = BASS_CUT.frequency;
      const thin = context.createBiquadFilter();
      Object.assign(thin, { type: 'highpass' });
      thin.frequency.value = THIN.from;
      const level = context.createGain();
      level.gain.value = 0;
      const send = context.createGain();
      send.gain.value = 0;
      bass.connect(thin).connect(level).connect(sum);
      thin.connect(send).connect(echo.input);

      const synth = createSynth(context, bass);
      synth.setMastered(true);
      const mouth = synth.createInput(VOICE);
      const buffer = toAudioBuffer(context, [voices[name]], singer.RATE);
      let singing = [];

      return {
        setTempo: synth.setTempo,
        /** Stellt die Regler zu einem Zeitpunkt ein. */
        set(settings, time) {
          level.gain.setTargetAtTime(settings.level, time, GLIDE);
          bass.gain.setTargetAtTime(settings.bass ? 0 : BASS_CUT.gain, time, GLIDE);
          thin.frequency.setTargetAtTime(THIN.from * (THIN.to / THIN.from) ** (settings.thin ?? 0), time, 0.05);
          send.gain.setTargetAtTime(settings.echo ?? 0, time, 0.004);
        },
        /** @param {{ step, time, duration, shift, hasBand, hasVoice, maxLength }} moment */
        play({ hasBand = true, hasVoice = true, maxLength, ...moment }) {
          if (hasBand) playBand(synth, song, moment);
          const note = hasVoice && noteAt(song, moment.step);
          if (note) singing = [...singing.slice(-3), playNote(context, mouth, buffer, note, { ...moment, maxLength })];
        },
        crash: (time) => synth.play('crash', { time, trim: 0.8 }),
        fill: (time, velocity) => synth.play('snare', { time, velocity, trim: 0.5 }),
        /** Verwirft auch, was schon für die nächsten Schritte vorgemerkt war. */
        release() {
          const now = context.currentTime;
          synth.release();
          singing.forEach((source) => source.stop(now + 0.06));
          singing = [];
          [bass.gain, thin.frequency, level.gain, send.gain].forEach((control) => control.cancelScheduledValues(now));
          level.gain.setTargetAtTime(0, now, 0.02);
          send.gain.setTargetAtTime(0, now, 0.004);
        },
      };
    }

    const a = createDeck('a');
    const b = createDeck('b');
    return {
      a, b, sum,
      setTempo(tempo) {
        [a, b, echo].forEach((part) => part.setTempo(tempo));
      },
      release() {
        [a, b].forEach((deck) => deck.release());
        echo.mute();
      },
      open: () => echo.open(),
    };
  }

  /** Punktiertes Echo hinter den Lautstärkereglern, damit es weiterklingt, wenn der Song schon weg ist. */
  function createEcho(context, destination) {
    const input = context.createDelay(2);
    const feedback = context.createGain();
    feedback.gain.value = 0.56;
    const damping = context.createBiquadFilter();
    damping.type = 'lowpass';
    damping.frequency.value = 2600;
    const output = context.createGain();
    input.connect(damping).connect(feedback).connect(input);
    damping.connect(output).connect(destination);
    return {
      input,
      setTempo: (tempo) => input.delayTime.setTargetAtTime((60 / tempo / 4) * 3, context.currentTime, 0.05),
      mute: () => output.gain.setTargetAtTime(0, context.currentTime, 0.02),
      open: () => output.gain.setTargetAtTime(1, context.currentTime, 0.02),
    };
  }

  window.Studio.createDecks = createDecks;
})();
