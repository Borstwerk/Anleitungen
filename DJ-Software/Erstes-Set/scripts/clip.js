/*
 * Ein Song im Set, von seinem Einstieg bis zu seinem Abgang. `data` beschreibt ihn vollständig. Deshalb klingt er live genauso
 * wie später auf dem Band: Beide Male baut ihn dieselbe Funktion.
 *
 * data: { song, tempo, start, entry, enter, heldAt, exit, stopAt }
 *   `start` in Sekunden, `entry` ist der Schlag des Einstiegs, `enter` und `exit.type` sind Arten zu wechseln (siehe song-form.js),
 *   `heldAt` ist der Zeitpunkt, ab dem das Outro im Kreis läuft. `start` darf vor dem Beginn der Aufnahme liegen, also negativ sein.
 */
(() => {
  'use strict';

  const { songForm } = window.Studio;
  const { SECTIONS, END, PHRASE } = songForm;

  const BEAT_LEVEL = 0.62; // Der Beat allein ist lauter berechnet als im ganzen Song.
  const EDGE = 0.008; // Sekunden, gegen Knacken
  const LOW = { frequency: 190, cut: -28 };
  const FADE_IN = 4;
  const ECHO = { beats: 0.75, feedback: 0.55, send: 0.8, catches: 2 };

  const describe = (song, tempo, start, { entry = 0, enter = 'cut' } = {}) => ({ song, tempo, start, entry, enter, heldAt: null, exit: null, stopAt: null });
  const beatAt = ({ start, entry, tempo }, time) => entry + ((time - start) * tempo) / 60;
  const timeAt = ({ start, entry, tempo }, beat) => start + ((beat - entry) * 60) / tempo;

  function createClip(context, destination, loops, data) {
    const beat = 60 / data.tempo;
    const at = (time) => Math.max(time, 0);
    const end = timeAt(data, END);
    const [bus, fader, send, feedback] = Array.from({ length: 4 }, () => context.createGain());
    const low = context.createBiquadFilter();
    const delay = context.createDelay(2);
    Object.assign(low, { type: 'lowshelf' });
    low.frequency.value = LOW.frequency;
    delay.delayTime.value = ECHO.beats * beat;
    feedback.gain.value = ECHO.feedback;
    send.gain.value = 0;
    bus.connect(low).connect(fader).connect(destination);
    low.connect(send).connect(delay).connect(destination);
    delay.connect(feedback).connect(delay);

    const voices = SECTIONS.filter(({ to }) => to > data.entry).map((section) => {
      const from = Math.max(section.from, data.entry);
      const begin = timeAt(data, from);
      const stop = section.to === END ? Infinity : timeAt(data, section.to);
      const buffer = loops[section.loop];
      const source = context.createBufferSource();
      const level = context.createGain();
      Object.assign(source, { buffer, loop: true });
      level.gain.value = section.loop === 'beat' ? BEAT_LEVEL : 1;
      source.connect(level).connect(bus);
      source.start(at(begin), ((from % PHRASE) * beat + Math.max(0, -begin)) % buffer.duration);
      if (stop < Infinity) {
        level.gain.setValueAtTime(level.gain.value, at(stop));
        level.gain.linearRampToValueAtTime(0, at(stop) + EDGE);
        source.stop(at(stop) + 2 * EDGE);
      }
      return { source, stop: at(stop) + 2 * EDGE };
    });

    const stopVoices = (time) => voices.forEach(({ source, stop }) => source.stop(at(Math.min(stop, time))));
    function closeFader(time, length = EDGE) {
      fader.gain.cancelScheduledValues(at(time));
      fader.gain.setValueAtTime(1, at(time));
      fader.gain.linearRampToValueAtTime(0, at(time + length) + EDGE);
    }

    if (data.enter === 'blend') {
      // Erst ohne Bass dazuschleichen, nach acht Schlägen den Bass übernehmen.
      const swap = data.start + PHRASE * beat;
      fader.gain.setValueAtTime(0, at(data.start));
      fader.gain.linearRampToValueAtTime(1, at(data.start + FADE_IN * beat));
      low.gain.setValueAtTime(LOW.cut, at(data.start));
      low.gain.setValueAtTime(LOW.cut, at(swap));
      low.gain.linearRampToValueAtTime(0, at(swap) + EDGE);
    }
    closeFader(end);

    /* ---------- Was mit dem laufenden Song passiert ---------- */

    const isOver = (time) => !data.heldAt && time >= end;

    function hold(time) {
      data.heldAt = time;
      fader.gain.cancelScheduledValues(at(end));
    }

    /** @param {number} time die Eins, auf der der nächste Song einsteigt */
    function leave(type, time) {
      data.exit = { type, at: time };
      if (isOver(time)) return;
      if (type === 'blend') {
        const swap = time + PHRASE * beat;
        const gone = swap + PHRASE * beat;
        if (!isOver(swap)) {
          low.gain.setValueAtTime(0, at(swap));
          low.gain.linearRampToValueAtTime(LOW.cut, at(swap) + EDGE);
          closeFader(swap, PHRASE * beat);
        }
        stopVoices(gone + 1);
        return;
      }
      if (type === 'echo') {
        send.gain.setValueAtTime(ECHO.send, at(time - ECHO.catches * beat));
        send.gain.setValueAtTime(0, at(time));
      }
      closeFader(time);
      stopVoices(time + 1);
    }

    /** Sofort still, auch das Echo. */
    function stop(time) {
      data.stopAt = time;
      [fader, send, feedback].forEach(({ gain }) => {
        gain.cancelScheduledValues(at(time));
        gain.setTargetAtTime(0, at(time), EDGE);
      });
      stopVoices(time + 0.2);
    }

    const { heldAt, exit, stopAt } = data;
    if (heldAt !== null) hold(heldAt);
    if (exit) leave(exit.type, exit.at);
    if (stopAt !== null) stop(stopAt);
    return { data, hold, leave, stop, isOver };
  }

  Object.assign(window.Studio, { createClip, clipData: { describe, beatAt, timeAt } });
})();
