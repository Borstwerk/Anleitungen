/*
 * Spielt alle acht Teile ständig im selben Takt und macht nur hörbar, was gewünscht ist. So bleibt immer alles zusammen.
 * Signalweg: Teil → Schalter → Tiefenregler des Songs → Limiter. Reste eines weggenommenen Teils laufen leise über einen Umweg.
 */
(() => {
  'use strict';

  const { toAudioBuffer, stemParts, STEMS } = window.Studio;

  const FADE = 0.012; // Zeitkonstante beim Umschalten
  const LEAD = 0.05; // Sekunden bis zum Einsatz
  const LEVEL = 0.6; // Platz für acht Teile ohne Übersteuern
  const LOWS = { frequency: 220, cut: -36 }; // wie der Klangregler am Mischpult
  /** So klingt, was eine Trennung übrig lässt: leise, ohne Tiefen, ein wenig blechern. Nachgestellt, nicht gemessen. */
  const RESIDUE = { level: 0.17, frequency: 2300, width: 0.6 };
  const LIMITER = { threshold: -5, knee: 3, ratio: 18, attack: 0.003, release: 0.12 };

  const beatLength = 60 / STEMS.tempo;

  /**
   * @typedef {{ parts: Set<string>, residues: Set<string>, isLowCut: boolean }} Mix
   * `parts` ist zu hören, von `residues` bleiben Reste, `isLowCut` dreht Song A die Tiefen heraus
   */
  function createStemPlayer(stems) {
    let context = null;
    let output = null;
    let lows = null;
    let buffers = null;
    let voices = null; // Map: Teil → { source, level, residue }
    let startTime = 0;

    function wake() {
      if (context) { context.resume(); return; }
      context = new AudioContext();
      const limiter = context.createDynamicsCompressor();
      Object.entries(LIMITER).forEach(([name, value]) => { limiter[name].value = value; });
      output = context.createAnalyser();
      limiter.connect(output).connect(context.destination);
      lows = Object.fromEntries(stemParts.songs.map(({ side }) => {
        const filter = context.createBiquadFilter();
        Object.assign(filter, { type: 'lowshelf' }).frequency.value = LOWS.frequency;
        const sum = context.createGain();
        sum.gain.value = LEVEL;
        filter.connect(sum).connect(limiter);
        return [side, filter];
      }));
      buffers = new Map([...stems].map(([id, { channels }]) => [id, toAudioBuffer(context, channels, STEMS.rate)]));
    }

    function createVoice({ id, side }) {
      const source = context.createBufferSource();
      Object.assign(source, { buffer: buffers.get(id), loop: true });
      const level = context.createGain();
      const residue = context.createGain();
      const tin = context.createBiquadFilter();
      Object.assign(tin, { type: 'bandpass' }).frequency.value = RESIDUE.frequency;
      tin.Q.value = RESIDUE.width;
      level.gain.value = 0;
      residue.gain.value = 0;
      source.connect(level).connect(lows[side]);
      source.connect(tin).connect(residue).connect(lows[side]);
      source.start(startTime);
      return { source, level, residue };
    }

    const timeOf = (beat) => startTime + beat * beatLength;

    /**
     * Schaltet um, sofort oder genau auf einem Schlag.
     * @param {Mix} mix
     * @param {number} [beat] Schlag seit dem Start, etwas in der Zukunft
     */
    function setMix({ parts, residues, isLowCut }, beat) {
      if (!voices) return;
      const time = Math.max(context.currentTime, beat === undefined ? 0 : timeOf(beat) - FADE);
      voices.forEach(({ level, residue }, id) => {
        glide(level.gain, parts.has(id) ? 1 : 0, time);
        glide(residue.gain, residues.has(id) ? RESIDUE.level : 0, time);
      });
      glide(lows.a.gain, isLowCut ? LOWS.cut : 0, time);
    }

    /** Ersetzt auch, was für gleich schon geplant war. */
    function glide(param, value, time) {
      param.cancelScheduledValues(context.currentTime);
      param.setTargetAtTime(value, time, FADE);
    }

    /** Beginnt von vorn auf der Eins. */
    function start(mix) {
      stop();
      wake();
      startTime = context.currentTime + LEAD;
      voices = new Map(stemParts.parts.map((part) => [part.id, createVoice(part)]));
      setMix(mix, 0);
    }

    function stop() {
      voices?.forEach(({ source, level, residue }) => {
        [level, residue].forEach(({ gain }) => glide(gain, 0, context.currentTime));
        source.stop(context.currentTime + FADE * 6);
      });
      voices = null;
    }

    /** Hörbarer Schlag seit dem Start. */
    const beatNow = () => (voices ? Math.max(0, (context.currentTime - (context.outputLatency ?? 0) - startTime) / beatLength) : 0);

    return {
      start, stop, setMix, beatNow,
      /** Schlag, der gerade berechnet wird. Er liegt kurz vor dem hörbaren, wichtig zum Vorausplanen. */
      beatAhead: (seconds) => (voices ? (context.currentTime + seconds - startTime) / beatLength : 0),
      get isPlaying() { return Boolean(voices); },
      /** Für automatische Tests. */
      get output() { return output; },
    };
  }

  /** Wie laut ein Teil an dieser Stelle ist, von 0 bis 1. */
  const createLevelReader = (stems) => (id, beat) => {
    const { levels } = stems.get(id);
    return levels[Math.floor((beat % STEMS.beats) * STEMS.levelsPerBeat)] ?? 0;
  };

  Object.assign(window.Studio, { createStemPlayer, createLevelReader });
})();
