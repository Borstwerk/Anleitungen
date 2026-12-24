/*
 * Das laufende Set: ein Song nach dem anderen, dazu das Band. Aufgenommen wird nicht der Ton, sondern jeder Handgriff mit seiner Uhrzeit.
 * Daraus berechnet tape.js später dieselbe Musik noch einmal.
 */
(() => {
  'use strict';

  const { songForm, clipData, createClip, createTapeInput, judgeChange } = window.Studio;
  const { PHRASE, CHANGES, END, tempoFor, canSync } = songForm;
  const { describe, beatAt, timeAt } = clipData;

  const LEAD = 0.06; // Sekunden bis zum Einsatz
  const MARGIN = 0.3; // Schläge. Wer knapper drückt, wechselt erst bei der nächsten Acht.
  const TAPE_LENGTH = 240; // Sekunden

  /** @param {{ store: object, onChange: () => void }} options */
  function createLiveSet({ store, onChange }) {
    let context = null;
    let input = null;
    let analyser = null;
    let samples = null;
    let songs = [];
    let index = -1;
    let current = null; // laufender Song, siehe clip.js
    let upcoming = null; // { clip, verdict, at }: schon eingeplant, aber noch nicht dran
    let lateUntil = 0; // Schlag, ab dem der nächste Song geladen ist. Nur für die Übung mit der Panne.
    let level = 0.5;
    let log = { clips: [], levels: [], changes: [] };
    let recordingFrom = null;
    let ticket = 0;
    let isStarting = false;

    function wake() {
      if (!context) {
        context = new AudioContext();
        input = createTapeInput(context);
        analyser = context.createAnalyser();
        input.input.connect(analyser);
        input.output.connect(context.destination);
        samples = new Float32Array(analyser.fftSize);
        input.setLevel(level);
      }
      context.resume();
    }

    const now = () => context?.currentTime ?? 0;
    const heard = () => now() - (context?.outputLatency ?? 0);
    const beat = () => (current ? Math.max(current.data.entry, beatAt(current.data, heard())) : 0);
    const next = () => songs[index + 1] ?? null;

    function prepareNext() {
      const song = next();
      if (!song) return;
      Object.keys(CHANGES).forEach((type) => store.get(song, tempoFor(type, current.data.tempo, song)).then(onChange));
    }

    function addClip(song, tempo, start, options) {
      const clip = createClip(context, input.input, store.peek(song, tempo), describe(song, tempo, start, options));
      log.clips.push(clip.data);
      return clip;
    }

    /* ---------- Musik ---------- */

    function load(names) {
      stop();
      songs = names.map(songForm.songOf);
      songs.forEach((song) => store.get(song));
    }

    /** @param {{ at?: number, entry?: number, arrives?: number }} options `at` ist der Platz im Set, `entry` der Schlag */
    async function start({ at = 0, entry = 0, arrives = 0 } = {}) {
      wake();
      silence();
      if (recordingFrom === null) log = { clips: [], levels: [], changes: [] };
      const mine = ++ticket;
      isStarting = true;
      onChange();
      await store.get(songs[at]);
      if (mine !== ticket) return;
      isStarting = false;
      index = at;
      lateUntil = arrives;
      current = addClip(songs[at], songs[at].tempo, now() + LEAD, { entry });
      prepareNext();
      onChange();
    }

    function silence() {
      ticket++;
      isStarting = false;
      [current, upcoming?.clip].forEach((clip) => clip?.stop(now()));
      if (upcoming) log.changes = log.changes.filter((change) => change !== upcoming.verdict);
      current = null;
      upcoming = null;
      index = -1;
    }

    /** @returns {'ok' | 'idle' | 'busy' | 'last' | 'loading'} */
    function change(type) {
      if (!current) return 'idle';
      if (upcoming) return 'busy';
      const song = next();
      if (!song) return 'last';
      const { data } = current;
      const tempo = tempoFor(type, data.tempo, song);
      if (!store.peek(song, tempo) || beat() < lateUntil) return 'loading';
      const position = beatAt(data, now());
      const phrase = Math.ceil((position + MARGIN) / PHRASE) * PHRASE;
      const isLate = data.heldAt === null && phrase > END; // Der Song ist aus, also sofort weiter.
      const target = isLate ? position : phrase;
      const time = isLate ? now() + LEAD : timeAt(data, target);
      const verdict = judgeChange({
        type, beat: target, isHeld: data.heldAt !== null, isSynced: canSync(data.tempo, song),
        pause: isLate ? Math.max(0, time - timeAt(data, END)) : 0, from: data.song, to: song, time,
      });
      current.leave(type, time);
      upcoming = { clip: addClip(song, tempo, time, { entry: CHANGES[type].entry, enter: type }), verdict, at: time };
      log.changes.push(verdict);
      onChange();
      return 'ok';
    }

    /** Lässt das Outro im Kreis laufen. @returns {'ok' | 'idle' | 'early' | 'over'} */
    function hold() {
      if (!current || upcoming) return 'idle';
      if (current.isOver(now())) return 'over';
      if (songForm.sectionAt(beat()).name !== 'outro') return 'early';
      if (current.data.heldAt === null) current.hold(now());
      onChange();
      return 'ok';
    }

    /* ---------- Band ---------- */

    function setLevel(value) {
      level = Math.min(Math.max(value, 0), 1);
      input?.setLevel(level);
      log.levels.push({ time: now(), level });
      onChange();
    }

    function record() {
      wake();
      const time = now();
      // Was schon verklungen ist, gehört nicht aufs neue Band.
      const isSounding = (data) => data === current?.data || data === upcoming?.clip.data;
      log = { clips: log.clips.filter(isSounding), levels: [{ time, level }], changes: upcoming ? [upcoming.verdict] : [] };
      recordingFrom = time;
      onChange();
    }

    /** Der Stand des Bands, auch während der Aufnahme. Zeiten in Sekunden seit dem Anfang des Bands. */
    function readTape(time = now()) {
      const from = recordingFrom;
      const shift = (value) => (value === null ? null : value - from);
      const clips = log.clips.filter(({ start: begin }) => begin < time).map((data) => ({
        ...data, start: shift(data.start), heldAt: shift(data.heldAt), stopAt: shift(data.stopAt),
        exit: data.exit && { ...data.exit, at: shift(data.exit.at) },
      }));
      return {
        length: time - from, clips,
        levels: log.levels.map((entry) => ({ ...entry, time: shift(entry.time) })),
        changes: log.changes.filter((entry) => entry.time < time).map((entry) => ({ ...entry, time: shift(entry.time) })),
      };
    }

    /** Hält Musik und Band an. @returns {object | null} das fertige Band */
    function stop() {
      const tape = recordingFrom === null ? null : readTape();
      silence();
      recordingFrom = null;
      onChange();
      return tape;
    }

    /** In jedem Bild aufrufen. @returns {object | null} das volle Band, wenn es gerade zu Ende ist */
    function follow() {
      if (upcoming && heard() >= upcoming.at) {
        current = upcoming.clip;
        upcoming = null;
        index++;
        lateUntil = 0;
        prepareNext();
      }
      return recordingFrom !== null && now() - recordingFrom >= TAPE_LENGTH ? stop() : null;
    }

    /** Spitze der letzten Millisekunden, 1 ist die Grenze zum Rot. */
    function peak() {
      if (!current) return 0;
      analyser.getFloatTimeDomainData(samples);
      return samples.reduce((highest, value) => Math.max(highest, Math.abs(value)), 0);
    }

    return {
      load, start, change, hold, stop, setLevel, record, readTape, follow, beat, peak, wake,
      get context() { return context; },
      get songs() { return songs; },
      get index() { return index; },
      get tempo() { return current?.data.tempo ?? 0; },
      get level() { return level; },
      get isPlaying() { return Boolean(current); },
      get isStarting() { return isStarting; },
      get isRecording() { return recordingFrom !== null; },
      get isHeld() { return Boolean(current) && current.data.heldAt !== null; },
      get isSilent() { return Boolean(current) && !upcoming && current.isOver(heard()); },
      get isNextReady() { return Boolean(next()) && beat() >= lateUntil; },
      /** Schläge bis zum eingeplanten Wechsel, sonst 0. */
      get wait() { return upcoming ? Math.max(0, beatAt(current.data, upcoming.at) - beat()) : 0; },
      get isWaiting() { return Boolean(upcoming); },
      /** Urteil über den letzten Wechsel, der schon zu hören ist. */
      get lastChange() { return log.changes.filter((entry) => entry !== upcoming?.verdict).at(-1) ?? null; },
      /** Schläge seit dem Einstieg des laufenden Songs. */
      get heardBeats() { return current ? beat() - current.data.entry : 0; },
    };
  }

  Object.assign(window.Studio, { createLiveSet, TAPE_LENGTH });
})();
