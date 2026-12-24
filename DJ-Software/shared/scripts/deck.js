/*
 * Ein Deck spielt einen Song wie eine Schallplatte: Schneller heißt auch höher.
 * Die Stelle im Song wird nicht mitgezählt, sondern aus der letzten Bewegung berechnet. Deshalb bleibt sie auch bei
 * Bremse, Rückspulen und Scratchen genau. Stellen nach außen sind Schläge, intern Sekunden der Aufnahme.
 */
(() => {
  'use strict';

  const { toAudioBuffer } = window.Studio;

  const FADE = 0.006;
  const BRAKE_TIME = 1.1;
  const SPIN = { speed: 5, time: 1 };
  const MAX_SCRATCH = 6;

  /** @param {(motion: { time, beat, rate }) => void} onMove meldet jede neue Bewegung, damit Effekte im Takt bleiben */
  function createDeck(context, destination, track, onMove) {
    const forward = toAudioBuffer(context, track.channels, track.rate);
    const { duration } = forward;
    const beatLength = 60 / track.tempo;
    const whole = { start: 0, end: duration };
    let backward = null; // entsteht erst beim ersten Rückwärtslauf
    let source = null;
    let level = null;
    let runsBackward = false;
    let motion = { time: 0, offset: 0, rate: 0, endRate: 0, ramp: 0 };
    let region = whole;
    let speed = 1; // eingestelltes Tempo, 1 ist das Original
    let status = 'stopped'; // 'stopped', 'playing', 'held' (Hand auf der Platte) oder 'ending' (Bremse, Rückspulen)
    let slip = null; // wo der Song ohne Roll wäre

    /* ---------- Stelle im Song ---------- */

    const wrap = (offset, { start, end }) => {
      const size = end - start;
      return start + ((((offset - start) % size) + size) % size);
    };

    /** Zurückgelegter Weg einer Bewegung, die gleichmäßig schneller oder langsamer wird. */
    function travelled({ rate, endRate, ramp }, elapsed) {
      const ramping = Math.min(elapsed, ramp);
      const bend = ramp ? ((endRate - rate) * ramping * ramping) / (2 * ramp) : 0;
      return rate * ramping + bend + endRate * (elapsed - ramping);
    }

    /** Beginnt die Schleife erst gleich, läuft der Song bis dahin normal weiter. */
    function offsetAt(time) {
      const offset = motion.offset + travelled(motion, Math.max(0, time - motion.time));
      const isBeforeLoop = motion.offset < region.start && offset < region.start;
      return isBeforeLoop ? offset : wrap(offset, region);
    }

    /** Wo der Song ohne `keepsTime`-Schleife jetzt wäre. */
    const slippedAt = (time) => wrap(slip.offset + (time - slip.time) * speed, whole);

    /* ---------- Bewegung ---------- */

    function silence(time) {
      if (!source) return;
      level.gain.setValueAtTime(1, time);
      level.gain.linearRampToValueAtTime(0, time + FADE);
      source.stop(time + FADE);
      source = null;
    }

    function reversed() {
      if (backward) return backward;
      // Mono reicht: Rückwärts läuft es nur kurz, und der Speicher bleibt klein.
      const mono = new Float32Array(forward.length);
      const [left, right] = track.channels;
      for (let i = 0; i < mono.length; i++) mono[mono.length - 1 - i] = (left[i] + right[i]) / 2;
      backward = toAudioBuffer(context, [mono], track.rate);
      return backward;
    }

    /** Startet ab einer Stelle neu. Ein negatives Tempo läuft rückwärts, `endRate` und `ramp` ändern es unterwegs. */
    function run(offset, rate, { endRate = rate, ramp = 0, time = context.currentTime } = {}) {
      silence(time);
      motion = { time, offset, rate, endRate, ramp };
      const isBackward = rate < 0 || endRate < 0;
      runsBackward = isBackward;
      source = context.createBufferSource();
      source.buffer = isBackward ? reversed() : forward;
      source.loop = true;
      if (region !== whole && !isBackward) Object.assign(source, { loopStart: region.start, loopEnd: region.end });
      source.playbackRate.setValueAtTime(Math.abs(rate), time);
      if (ramp) source.playbackRate.linearRampToValueAtTime(Math.abs(endRate), time + ramp);
      level = context.createGain();
      level.gain.setValueAtTime(0, time);
      level.gain.linearRampToValueAtTime(1, time + FADE);
      source.connect(level).connect(destination);
      source.start(time, isBackward ? (duration - offset) % duration : offset);
      onMove({ time, beat: offset / beatLength, rate });
    }

    /** Ändert das Tempo der laufenden Platte. Ein Richtungswechsel braucht eine neue Quelle. */
    function steer(rate) {
      const time = Math.max(context.currentTime, motion.time); // der Start kann noch kurz bevorstehen
      const offset = offsetAt(time);
      const isTurning = rate !== 0 && (rate < 0) !== runsBackward;
      if (!source || isTurning) run(offset, rate);
      else {
        motion = { time, offset, rate, endRate: rate, ramp: 0 };
        source.playbackRate.setValueAtTime(Math.abs(rate), time);
        if (status === 'playing') onMove({ time, beat: offset / beatLength, rate });
      }
    }

    /* ---------- Bedienung ---------- */

    function play(beat, time = context.currentTime) {
      region = whole;
      slip = null;
      status = 'playing';
      run(wrap((beat ?? offsetAt(time) / beatLength) * beatLength, whole), speed, { time });
    }

    function stop() {
      const offset = offsetAt(context.currentTime);
      silence(context.currentTime);
      region = whole;
      slip = null;
      status = 'stopped';
      motion = { time: context.currentTime, offset, rate: 0, endRate: 0, ramp: 0 };
    }

    /** Tempo in Schlägen pro Minute. */
    function setTempo(tempo) {
      const next = tempo / track.tempo;
      if (Math.abs(next - speed) < 1e-6) return;
      speed = next;
      if (status === 'playing') steer(speed);
    }

    /**
     * Wiederholt ein Stück. `null` lässt weiterlaufen, `keepsTime` springt dabei dorthin, wo der Song sonst wäre.
     * @param {number} [from] erster Schlag, auch knapp voraus, sonst der laufende Rasterpunkt. Eine laufende Schleife behält ihren Anfang.
     */
    function loop(beats, keepsTime = false, from = null) {
      if (status !== 'playing') return;
      const time = context.currentTime;
      const offset = offsetAt(time);
      if (beats === null) {
        const returnTo = slip ? slippedAt(time) : offset;
        region = whole;
        slip = null;
        run(returnTo, speed);
        return;
      }
      if (keepsTime) slip ??= { time, offset };
      const size = beats * beatLength;
      // Schon in einer Schleife: am selben Anfang bleiben, sonst wandert sie beim Verkürzen.
      const first = from === null ? Math.floor(offset / size + 1e-6) * size : from * beatLength;
      const start = Math.min(region === whole ? first : region.start, duration - size); // muss noch in den Song passen
      region = { start, end: start + size };
      run(offset < start ? offset : wrap(offset, region), speed);
    }

    /** Läuft aus wie beim Druck auf Stopp am Plattenspieler. */
    function brake() {
      if (status !== 'playing') return;
      const offset = offsetAt(context.currentTime);
      region = whole;
      status = 'ending';
      run(offset, speed, { endRate: 0, ramp: BRAKE_TIME });
    }

    function backspin() {
      if (status !== 'playing') return;
      const offset = offsetAt(context.currentTime);
      region = whole;
      status = 'ending';
      run(offset, -SPIN.speed, { endRate: -0.05, ramp: SPIN.time });
    }

    let wasPlaying = false;

    /** Hand auf die Platte: Ab jetzt bestimmt `scratch` das Tempo. */
    function hold() {
      if (status === 'held') return;
      reversed(); // jetzt vorbereiten, sonst hakt der erste Zug nach hinten
      wasPlaying = status === 'playing';
      const offset = offsetAt(context.currentTime);
      region = whole;
      slip = null;
      status = 'held';
      run(offset, 0);
    }

    function scratch(rate) {
      if (status === 'held') steer(Math.min(Math.max(rate, -MAX_SCRATCH), MAX_SCRATCH));
    }

    function letGo() {
      if (status !== 'held') return;
      if (wasPlaying) play();
      else stop();
    }

    /** Beendet Bremse und Rückspulen, sobald die Platte steht. In jedem Bild aufrufen. */
    function settle() {
      if (status === 'ending' && context.currentTime > motion.time + motion.ramp) stop();
    }

    return {
      track, play, stop, setTempo, loop, brake, backspin, hold, scratch, letGo, settle,
      get status() { return status; },
      get isPlaying() { return status === 'playing'; },
      get tempo() { return speed * track.tempo; },
      get isRolling() { return Boolean(slip); },
      /** Schleife in Schlägen oder `null`. */
      get region() { return region === whole ? null : { start: region.start / beatLength, end: region.end / beatLength }; },
      /** Stelle in Schlägen, an der der Song im Hintergrund weiterläuft, oder `null`. */
      get slippedBeat() { return slip ? slippedAt(context.currentTime) / beatLength : null; },
      /** Hörbare Stelle in Schlägen. */
      beat: (time = context.currentTime - (context.outputLatency ?? 0)) => offsetAt(time) / beatLength,
    };
  }

  window.Studio.createDeck = createDeck;
})();
