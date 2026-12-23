/* Schreibt eine Aufnahme als WAV-Datei: 16 Bit, unkomprimiert. */
(() => {
  'use strict';

  const HEADER = 44;
  const BYTES = 2; // pro Messwert
  const FULL_SCALE = 32767;

  /** @param {AudioBuffer} recording */
  function toWavFile(recording) {
    const { numberOfChannels, sampleRate, length } = recording;
    const channels = Array.from({ length: numberOfChannels }, (_, index) => recording.getChannelData(index));
    const frame = numberOfChannels * BYTES;
    const view = new DataView(new ArrayBuffer(HEADER + length * frame));
    const text = (at, letters) => [...letters].forEach((letter, index) => view.setUint8(at + index, letter.charCodeAt(0)));

    text(0, 'RIFF');
    view.setUint32(4, view.byteLength - 8, true);
    text(8, 'WAVEfmt ');
    view.setUint32(16, 16, true); // Länge dieses Abschnitts
    view.setUint16(20, 1, true); // unkomprimiert
    view.setUint16(22, numberOfChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * frame, true);
    view.setUint16(32, frame, true);
    view.setUint16(34, BYTES * 8, true);
    text(36, 'data');
    view.setUint32(40, length * frame, true);
    for (let i = 0; i < length; i++) {
      channels.forEach((samples, side) => {
        const sample = Math.min(1, Math.max(-1, samples[i]));
        view.setInt16(HEADER + i * frame + side * BYTES, Math.round(sample * FULL_SCALE), true);
      });
    }
    return new Blob([view], { type: 'audio/wav' });
  }

  window.Studio.toWavFile = toWavFile;
})();
