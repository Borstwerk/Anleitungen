/* Spielt eine Aufnahme in Schleife. Eine neue Aufnahme übernimmt an derselben Stelle, ohne Knacken. */
(() => {
  'use strict';

  const FADE = 0.03;

  /** @param {Float32Array[]} channels ein Kanal für Mono, zwei für Stereo */
  function toAudioBuffer(context, channels, rate) {
    const buffer = context.createBuffer(channels.length, channels[0].length, rate);
    channels.forEach((samples, index) => buffer.copyToChannel(samples, index));
    return buffer;
  }

  function createLoopPlayer(context, destination = context.destination) {
    let current = null; // { source, level, duration }
    let startTime = 0;

    function position(time = context.currentTime) {
      if (!current) return 0;
      const { duration } = current;
      return (((time - startTime) % duration) + duration) % duration;
    }

    function fadeOut({ source, level }, time) {
      level.gain.setValueAtTime(1, time);
      level.gain.linearRampToValueAtTime(0, time + FADE);
      source.onended = null;
      source.stop(time + FADE);
    }

    /**
     * @param {AudioBuffer} buffer
     * @param {() => void} onEnd wenn angegeben, läuft die Aufnahme nur einmal von vorn
     */
    function play(buffer, onEnd) {
      const time = context.currentTime + 0.02;
      const isTakingOver = current?.duration === buffer.duration && !onEnd;
      if (!isTakingOver) startTime = time;
      const source = context.createBufferSource();
      const level = context.createGain();
      Object.assign(source, { buffer, loop: !onEnd, onended: onEnd ?? null });
      source.connect(level).connect(destination);
      level.gain.setValueAtTime(0, time);
      level.gain.linearRampToValueAtTime(1, time + FADE);
      const previous = current;
      current = { source, level, duration: buffer.duration };
      source.start(time, position(time));
      if (previous) fadeOut(previous, time);
    }

    function stop() {
      if (current) fadeOut(current, context.currentTime);
      current = null;
    }

    return {
      play, stop,
      /** Zeitpunkt, an dem die Schleife begann. Daran richten sich Effekte im Takt aus. */
      get startTime() { return startTime; },
      /** Hörbare Stelle in Sekunden seit dem Anfang der Aufnahme. */
      position: () => position(context.currentTime - (context.outputLatency ?? 0)),
    };
  }

  Object.assign(window.Studio, { createLoopPlayer, toAudioBuffer });
})();
