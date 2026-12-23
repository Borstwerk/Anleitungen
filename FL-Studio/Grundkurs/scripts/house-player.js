/* Bringt den Song zum Klingen: live mit Taktgeber oder am Stück als Datei. Beides nutzt denselben Plan. */
(() => {
  'use strict';

  const { createSynth, createClock, houseSong } = window.Studio;
  const { planStep, rooms, SONG_STEPS, LOOP_STEPS, lengthOf } = houseSong;

  const RATE = 44100;
  const TAIL = 2; // Sekunden, in denen der Hall ausklingt
  const LEAD_IN = 0.05;
  const METER_WINDOW = 2048; // Samples, länger als ein Bild bei 60 Hz, damit keine Spitze durchrutscht
  const CLICK = { voice: 'rim', trim: 0.45, first: 1, other: 0.5 };
  const ALL_OPEN = new Set(rooms.map(({ name }) => name));

  /** Hall und Klang des Mixes. Ohne offenen Mixer bleibt alles trocken und matt. */
  function applyMix(synth, song, isMixed) {
    synth.setDucking(false);
    synth.setWetness(song.reverb / 50);
    synth.setMastered(isMixed);
    synth.setTempo(song.tempo);
  }

  /**
   * Misst links und rechts getrennt. Ein einzelner AnalyserNode mischt beide zu Mono und zeigt zu wenig an.
   * @returns {() => number} lautester Moment gerade eben, 1 ist die Grenze zum Übersteuern
   */
  function createPeakMeter(context, source) {
    const splitter = context.createChannelSplitter(2);
    source.connect(splitter);
    const sides = [0, 1].map((side) => {
      const analyser = context.createAnalyser();
      analyser.fftSize = METER_WINDOW;
      splitter.connect(analyser, side);
      return analyser;
    });
    const samples = new Float32Array(METER_WINDOW);
    return () => sides.reduce((loudest, analyser) => {
      analyser.getFloatTimeDomainData(samples);
      return samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), loudest);
    }, 0);
  }

  const playSound = (synth, { voice, trim, velocity, notes, length }, time, stepTime) => synth.play(
    voice, { time, trim, velocity, notes, duration: length * stepTime });

  /**
   * @param {() => { song, open: Set<string>, hasClick: boolean }} getScene fragt vor jedem Schritt den aktuellen Stand ab
   */
  function createHousePlayer(getScene) {
    const context = new AudioContext({ sampleRate: RATE });
    const synth = createSynth(context);
    const readPeak = createPeakMeter(context, synth.sum);
    let start = 0; // Schritt, bei dem die Wiedergabe begann

    const clock = createClock(context, getScene().song.tempo, ({ position, time, duration }) => {
      const { song, open, hasClick } = getScene();
      const place = (start + position) % (open.has('playlist') ? SONG_STEPS : LOOP_STEPS);
      const sounds = planStep(song, open, place);
      sounds.forEach((sound) => playSound(synth, sound, time, duration));
      if (hasClick && place % 4 === 0) {
        const velocity = place % 16 ? CLICK.other : CLICK.first;
        synth.play(CLICK.voice, { time, velocity, trim: CLICK.trim });
      }
      return { place, sounds };
    });

    return {
      context, clock, readPeak,
      play(from = 0) {
        context.resume();
        clock.stop();
        synth.release();
        start = from;
        clock.start();
      },
      stop() {
        clock.stop();
        synth.release();
      },
      apply(song, isMixed) {
        clock.setTempo(song.tempo);
        applyMix(synth, song, isMixed);
      },
      /** Einzelner Ton zum Ausprobieren. */
      tap(voice, notes, duration = 0.45) {
        context.resume();
        synth.play(voice, { time: context.currentTime + 0.01, notes, duration });
      },
    };
  }

  /** Rechnet den ganzen Song aus, schneller als er dauert. */
  async function renderSong(song) {
    const context = new OfflineAudioContext(2, Math.ceil(RATE * (LEAD_IN + lengthOf(song) + TAIL)), RATE);
    const synth = createSynth(context);
    applyMix(synth, song, true);
    const stepTime = lengthOf(song) / SONG_STEPS;
    for (let place = 0; place < SONG_STEPS; place++) {
      planStep(song, ALL_OPEN, place).forEach((sound) => playSound(synth, sound, LEAD_IN + place * stepTime, stepTime));
    }
    return context.startRendering();
  }

  Object.assign(window.Studio, { createHousePlayer, renderSong });
})();
