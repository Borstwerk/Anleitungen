/* Berechnet aus einem Band die fertige Aufnahme und macht daraus eine WAV-Datei. */
(() => {
  'use strict';

  const { createClip, createTapeInput, LOOP } = window.Studio;
  const { rate } = LOOP;

  const HEADER = 44; // Bytes
  const BYTES = 2; // je Wert, also 16 Bit
  const FULL_SCALE = 32767;

  /**
   * @param {{ length: number, clips: object[], levels: { time: number, level: number }[] }} tape siehe live-set.js
   * @returns {Promise<AudioBuffer>}
   */
  async function renderTape({ length, clips, levels }, store) {
    const context = new OfflineAudioContext(2, Math.max(1, Math.ceil(length * rate)), rate);
    const input = createTapeInput(context);
    input.output.connect(context.destination);
    levels.forEach(({ time, level }) => input.setLevel(level, time));
    const loops = await Promise.all(clips.map(({ song, tempo }) => store.get(song, tempo)));
    clips.forEach((data, index) => createClip(context, input.input, loops[index], { ...data }));
    return context.startRendering();
  }

  /** @returns {Blob} */
  function toWavFile(buffer) {
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, side) => buffer.getChannelData(side));
    const frame = channels.length * BYTES;
    const size = buffer.length * frame;
    const view = new DataView(new ArrayBuffer(HEADER + size));
    const text = (offset, value) => [...value].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
    text(0, 'RIFF');
    view.setUint32(4, HEADER - 8 + size, true);
    text(8, 'WAVEfmt ');
    view.setUint32(16, 16, true); // Länge der Formatangaben
    view.setUint16(20, 1, true); // unkomprimiert
    view.setUint16(22, channels.length, true);
    view.setUint32(24, buffer.sampleRate, true);
    view.setUint32(28, buffer.sampleRate * frame, true);
    view.setUint16(32, frame, true);
    view.setUint16(34, BYTES * 8, true);
    text(36, 'data');
    view.setUint32(40, size, true);
    for (let i = 0; i < buffer.length; i++) {
      channels.forEach((samples, side) => {
        view.setInt16(HEADER + i * frame + side * BYTES, Math.round(Math.min(Math.max(samples[i], -1), 1) * FULL_SCALE), true);
      });
    }
    return new Blob([view], { type: 'audio/wav' });
  }

  /** Welcher Song auf welchem Stück Band liegt. */
  function segmentsOf({ length, clips }) {
    const pieces = clips.map(({ song, start }, index) => ({
      song, from: Math.max(0, start), to: Math.min(length, clips[index + 1]?.start ?? length),
    }));
    if (pieces.length && pieces[0].from > 0) pieces.unshift({ song: null, from: 0, to: pieces[0].from });
    return (pieces.length ? pieces : [{ song: null, from: 0, to: length }]).filter(({ from, to }) => to > from);
  }

  Object.assign(window.Studio, { renderTape, toWavFile, segmentsOf });
})();
