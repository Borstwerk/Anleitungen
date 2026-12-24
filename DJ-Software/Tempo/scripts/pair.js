/*
 * Zwei Songs, die gleichzeitig laufen. A gibt das Tempo vor, B lässt sich schneller, langsamer, vor und zurück stellen.
 * A ist links zu hören, B rechts. Von B läuft nur der Beat, damit sich die Tonarten nicht reiben.
 */
(() => {
  'use strict';

  const { createLoopShelf, createDeck, crateSongs, LOOP } = window.Studio;

  const RANGE = 0.08; // plus und minus acht Prozent
  const NUDGE = { beats: 0.05, speed: 0.08 }; // so weit schiebt ein Druck, so viel schneller läuft B dabei
  const LEVEL = 0.62;
  const PAN = { a: -0.55, b: 0.55 };
  const BAR = 4;
  const LEAD = 0.06; // Sekunden, damit beide wirklich im selben Moment starten
  const NAMES = ['a', 'b'];

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const songOf = (name) => crateSongs.find((song) => song.name === name);
  /** Abstand zur nächsten gemeinsamen Stelle, von -size/2 bis size/2. */
  const wrapped = (distance, size) => ((((distance + size / 2) % size) + size) % size) - size / 2;

  function createPair() {
    const shelves = { a: createLoopShelf(), b: createLoopShelf({ isBeatOnly: true }) };
    const state = {
      songs: { a: null, b: null },
      channels: null, // erst nach dem Berechnen da
      pitch: 0, // Tempo von B, -1 bis 1
      lag: 0, // Schläge, um die B beim gemeinsamen Start versetzt ist
      gridShift: 0, // so weit liegt das Raster von B neben den wirklichen Schlägen
      isSynced: false,
    };
    let context = null;
    let outputs = null;
    let decks = null;
    let nudge = { direction: 0, until: 0, timer: 0 };
    let startTime = 0; // letzter gemeinsamer Start, liegt anfangs kurz in der Zukunft

    /** Browser erlauben Ton erst nach einer Eingabe. */
    function wake() {
      context ??= new AudioContext();
      context.resume();
      outputs ??= Object.fromEntries(NAMES.map((name) => {
        const gain = context.createGain();
        gain.gain.value = LEVEL;
        gain.connect(new StereoPannerNode(context, { pan: PAN[name] })).connect(context.destination);
        return [name, gain];
      }));
      if (decks || !state.channels) return Boolean(decks);
      decks = Object.fromEntries(NAMES.map((name) => [
        name, createDeck(context, outputs[name], { channels: state.channels[name], rate: LOOP.rate, tempo: state.songs[name].tempo }, () => {}),
      ]));
      applyTempo();
      return true;
    }

    /**
     * Legt zwei neue Songs auf. Beide stehen danach still.
     * @param {{ songs: [string, string], pitch?: number, lag?: number, gridShift?: number }} setup
     */
    async function load({ songs, pitch = 0, lag = 0, gridShift = 0 }) {
      stop();
      decks = null;
      const next = { a: songOf(songs[0]), b: songOf(songs[1]) };
      Object.assign(state, { songs: next, channels: null, pitch, lag, gridShift, isSynced: false });
      const [a, b] = await Promise.all(NAMES.map((name) => shelves[name].get(next[name])));
      // Inzwischen kann schon das nächste Paar gewählt sein.
      if (state.songs === next) state.channels = { a, b };
      return state.songs === next;
    }

    /* ---------- Tempo ---------- */

    const tempoOf = (name) => state.songs[name].tempo * (name === 'b' ? 1 + state.pitch * RANGE : 1);
    const pitchFor = (tempo) => (tempo / state.songs.b.tempo - 1) / RANGE;

    function applyTempo() {
      if (!decks) return;
      decks.b.setTempo(tempoOf('b') * (1 + nudge.direction * NUDGE.speed));
    }

    /** Auf ein Zehntel genau, so wie die Programme es anzeigen. Wer selbst regelt, verlässt Sync. */
    function setTempo(tempo) {
      state.isSynced = false;
      state.pitch = clamp(pitchFor(Math.round(tempo * 10) / 10), -1, 1);
      applyTempo();
    }

    /** Lässt B kurz schneller (1) oder langsamer (-1) laufen. Mehrmals drücken schiebt weiter. */
    function push(direction) {
      if (!isPlaying('b')) return;
      const time = context.currentTime;
      const length = NUDGE.beats / (NUDGE.speed * (tempoOf('b') / 60));
      const until = (nudge.direction === direction ? nudge.until : time) + length;
      clearTimeout(nudge.timer);
      nudge = { direction, until, timer: setTimeout(endPush, (until - time) * 1000) };
      applyTempo();
    }

    function endPush() {
      clearTimeout(nudge.timer);
      nudge = { direction: 0, until: 0, timer: 0 };
      applyTempo();
    }

    /** Gleicht Tempo und Raster an. Liegt das Raster von B daneben, liegen es auch die Schläge. */
    function toggleSync() {
      state.isSynced = !state.isSynced;
      if (!state.isSynced) return;
      state.pitch = clamp(pitchFor(tempoOf('a')), -1, 1);
      endPush();
      if (!isPlaying('a') || !isPlaying('b')) return;
      const time = Math.max(context.currentTime, startTime);
      const beat = decks.b.beat(time);
      decks.b.play(beat - wrapped(beat - state.gridShift - decks.a.beat(time), 1), time);
    }

    /* ---------- Start und Stopp ---------- */

    const isPlaying = (name) => Boolean(decks?.[name].isPlaying);

    /** Startet einen Song am Anfang. @returns {boolean} ob schon etwas da ist */
    function startOne(name, beat = 0) {
      if (!wake()) return false;
      decks[name].play(beat, context.currentTime);
      return true;
    }

    function startBoth() {
      if (!wake()) return false;
      startTime = context.currentTime + LEAD;
      decks.a.play(0, startTime);
      decks.b.play((state.lag + LOOP.beats) % LOOP.beats, startTime);
      return true;
    }

    function stop(names = NAMES) {
      names.forEach((name) => { if (isPlaying(name)) decks[name].stop(); });
      endPush();
    }

    /* ---------- Vergleich ---------- */

    const beatOf = (name) => (isPlaying(name) ? decks[name].beat() : (name === 'b' ? state.lag : 0));
    const distance = () => beatOf('b') - beatOf('a');

    return {
      state, load, wake, startOne, startBoth, stop, setTempo, push, toggleSync, isPlaying, tempoOf, beatOf,
      /** Verschiebt den Regler um einen Anteil des ganzen Wegs. */
      moveTempo(change) { setTempo(state.songs.b.tempo * (1 + clamp(state.pitch + change, -1, 1) * RANGE)); },
      /** Versatz von B in Schlägen, -0,5 bis 0,5. Positiv heißt: B ist zu früh. */
      phase: () => wrapped(distance(), 1),
      /** Versatz innerhalb eines Takts, -2 bis 2. */
      barPhase: () => wrapped(distance(), BAR),
      get isReady() { return Boolean(state.channels); },
      get range() { return [1 - RANGE, 1 + RANGE].map((factor) => Math.round(state.songs.b.tempo * factor * 10) / 10); },
    };
  }

  window.Studio.createPair = createPair;
})();
