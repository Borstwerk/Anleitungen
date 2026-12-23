/* Liest eine Aufnahme von der Festplatte. Sie bleibt im Browser und wird nirgendwohin geschickt. */
(() => {
  'use strict';

  const MAX_SECONDS = 90;

  /**
   * @returns {Promise<{ buffer: AudioBuffer, label: string }>} höchstens die ersten 90 Sekunden
   * @throws wenn der Browser das Format nicht lesen kann
   */
  async function readAudioFile(file, context) {
    const decoded = await context.decodeAudioData(await file.arrayBuffer());
    if (decoded.duration <= MAX_SECONDS) return { buffer: decoded, label: file.name };
    const length = MAX_SECONDS * decoded.sampleRate;
    const channels = Array.from({ length: decoded.numberOfChannels }, (_, index) => decoded.getChannelData(index).slice(0, length));
    return { buffer: window.Studio.toAudioBuffer(context, channels, decoded.sampleRate), label: `${file.name}, erste ${MAX_SECONDS} Sekunden` };
  }

  const UNREADABLE_FILE = 'Diese Datei kann der Browser nicht lesen. Nimm WAV oder MP3.';

  Object.assign(window.Studio, { readAudioFile, UNREADABLE_FILE });
})();
