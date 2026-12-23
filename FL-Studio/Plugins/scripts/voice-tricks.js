/* Hörbeispiele: elf Tricks mit einer Stimme und drei Vergleiche zur Reihenfolge. Jedes entsteht erst, wenn es gebraucht wird. */
(() => {
  'use strict';

  const { sources, singer, renderThrough, toAudioBuffer } = window.Studio;
  const { RATE, BEAT, LENGTH, MELODY, chordAt, renderVoice } = sources;
  const { render, filter, gain, noiseSource, toFrequency, peakOf, scaled } = singer;

  const mix = (...tracks) => tracks[0].map((_, i) => tracks.reduce((sum, track) => sum + track[i], 0));
  const reversed = (samples) => samples.slice().reverse();
  const toIndex = (beat) => Math.round(beat * BEAT * RATE);

  /** Schickt eine Aufnahme durch einen Aufbau aus Knoten. `build(context, source, destination)` verbindet sie. */
  const process = (samples, build) => render(samples.length, (context, destination) => {
    const source = context.createBufferSource();
    source.buffer = toAudioBuffer(context, [samples], RATE);
    build(context, source, destination);
    source.start();
  });

  /* ---------- Tonhöhe ---------- */

  const OFF_KEY = [-45, 35, -50, -38, 42, -40, 36, -44];
  const NEW_MELODY = [60, 64, 67, 69, 72, 69, 67, 64];

  /** Zwei weitere Stimmen aus den Akkordtönen über und unter der Melodie. */
  async function harmonize() {
    const chordTones = (beat) => [...chordAt(beat), ...chordAt(beat).map((note) => note + 12), ...chordAt(beat).map((note) => note - 12)].sort((a, b) => a - b);
    const above = MELODY.map(({ beat, note }) => chordTones(beat).find((tone) => tone > note + 2));
    const below = MELODY.map(({ beat, note }) => chordTones(beat).findLast((tone) => tone < note - 2));
    const [lead, high, low] = await Promise.all([{}, { notes: above }, { notes: below }].map(renderVoice));
    return mix(lead, scaled(high, 0.6), scaled(low, 0.6));
  }

  /* ---------- Vocoder ---------- */

  const BANDS = 20;

  /** Die Stimme öffnet und schließt zwanzig Tore, durch die ein Synthesizer-Akkord klingt. */
  const vocode = (voice) => process(voice, (context, source, destination) => {
    const output = gain(context, 5, destination);
    const synth = context.createGain();
    const rectified = Float32Array.from({ length: 257 }, (_, i) => Math.abs(i / 128 - 1));
    [0, 4].forEach((beat) => [-12, 0, 0, 0].forEach((octave, index) => {
      const tone = context.createOscillator();
      tone.type = 'sawtooth';
      tone.frequency.value = toFrequency(chordAt(beat)[index] + octave);
      tone.connect(gain(context, 0.2, synth));
      tone.start(beat * BEAT);
      tone.stop((beat + 4) * BEAT);
    }));
    const hiss = noiseSource(context, LENGTH / RATE); // macht S-Laute verständlich
    hiss.connect(gain(context, 0.09, synth));
    hiss.start();
    for (let band = 0; band < BANDS; band++) {
      const frequency = 130 * (7500 / 130) ** (band / (BANDS - 1));
      const gate = gain(context, 0, output);
      synth.connect(filter(context, 'bandpass', frequency, 7, gate));
      const follower = context.createWaveShaper();
      follower.curve = rectified;
      const smooth = filter(context, 'lowpass', 28, 0, gain(context, 9, gate.gain));
      follower.connect(smooth);
      source.connect(filter(context, 'bandpass', frequency, 7, follower));
    }
  });

  /* ---------- Klang ---------- */

  const telephone = (voice) => process(voice, (context, source, destination) => {
    const speaker = context.createWaveShaper();
    speaker.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh(4 * (i / 256 - 1)));
    speaker.connect(filter(context, 'lowpass', 2900, 1, gain(context, 0.75, destination)));
    source.connect(filter(context, 'highpass', 450, 1, filter(context, 'highpass', 450, 0, speaker)));
  });

  /* ---------- Schnipsel ---------- */

  /** Neuer Rhythmus aus Stücken der Aufnahme: [Schlag im Ergebnis, Schlag in der Aufnahme, Länge]. */
  const CHOPS = [
    [0, 0, 0.5], [0.75, 0, 0.25], [1, 1.5, 0.5], [1.75, 0, 0.25], [2, 2, 0.5], [2.5, 2, 0.25], [3, 1, 0.5], [3.5, 1.5, 0.5],
    [4, 4, 0.5], [4.75, 4, 0.25], [5, 5.5, 0.5], [5.75, 4, 0.25], [6, 6, 0.5], [6.5, 6, 0.25], [6.75, 6, 0.25], [7, 5, 0.5], [7.5, 5.5, 0.5],
  ];
  const FADE = 0.006 * RATE;

  function chop(voice) {
    const result = new Float32Array(LENGTH);
    CHOPS.forEach(([to, from, length]) => {
      const count = toIndex(length * 0.92);
      for (let i = 0; i < count; i++) {
        result[toIndex(to) + i] = (voice[toIndex(from) + i] ?? 0) * Math.min(1, i / FADE, (count - i) / FADE);
      }
    });
    return result;
  }

  /** Hall, der auf ein Wort zuläuft: umgedrehtes Wort mit Hall, das Ergebnis wieder umgedreht. */
  async function swell(voice) {
    const word = new Float32Array(LENGTH);
    const [from, to] = [toIndex(4), toIndex(5)];
    word.set(voice.subarray(from, to), 0);
    const [wet] = await renderThrough(reversed(word), [{ name: 'reverb', amount: 1 }]);
    const tail = reversed(wet);
    const result = voice.slice();
    result.fill(0, toIndex(2.95), from); // Platz für den Anlauf
    for (let i = 0; i < toIndex(2); i++) result[from - i] += tail[(LENGTH - i) % LENGTH] * 1.6 * (1 - i / toIndex(2));
    return result;
  }

  /** Echo nur auf dem letzten Ton jeder Zeile. */
  async function throwEcho(voice) {
    const lastWords = new Float32Array(LENGTH);
    [[2, 2.9], [6, 6.9]].forEach(([from, to]) => lastWords.set(voice.subarray(toIndex(from), toIndex(to)), toIndex(from)));
    const [wet] = await renderThrough(lastWords, [{ name: 'delay', amount: 0.75 }]);
    return mix(voice, wet.map((value, i) => value - lastWords[i] * 0.9));
  }

  /** Der lange Ton am Ende jeder Zeile wird auf seinem letzten Schlag in vier gleiche Stücke zerhackt. */
  function stutter(voice) {
    const result = voice.slice();
    const slice = toIndex(0.25);
    [[3, 2], [7, 6]].forEach(([to, from]) => {
      for (let i = 0; i < slice * 4; i++) {
        const within = i % slice;
        result[toIndex(to) + i] = voice[toIndex(from) + within] * Math.min(1, within / FADE, (slice - within) / FADE);
      }
    });
    return result;
  }

  /** Name des Beispiels: berechnet die Stimme, die Begleitung kommt dazu. */
  const TRICKS = {
    voice: () => renderVoice(),
    offkey: () => renderVoice({ cents: OFF_KEY }),
    autotune: () => renderVoice({ isHard: true }),
    notes: () => renderVoice({ notes: NEW_MELODY }),
    harmony: harmonize,
    mickey: () => renderVoice({ transpose: 7, formant: 2 ** (7 / 12) }),
    high: () => renderVoice({ transpose: 7 }),
    small: () => renderVoice({ formant: 1.22 }),
    large: () => renderVoice({ formant: 0.8 }),
    vocoder: async () => vocode(await renderVoice()),
    telephone: async () => telephone(await renderVoice()),
    chops: async () => chop(await renderVoice()),
    stutter: async () => stutter(await renderVoice()),
    reverse: async () => reversed(await renderVoice()),
    swell: async () => swell(await renderVoice()),
    throw: async () => throwEcho(await renderVoice()),
  };

  /* ---------- Reihenfolge ---------- */

  const step = (name, amount) => ({ name, amount });
  const ORDERS = {
    'order:dirt-first': ['voice', [step('distortion', 0.75), step('reverb', 0.7)]],
    'order:cave-first': ['voice', [step('reverb', 0.7), step('distortion', 0.75)]],
    'order:peck-first': ['voice', [step('stutter', 0.5), step('reverb', 0.75)]],
    'order:peck-last': ['voice', [step('reverb', 0.75), step('stutter', 0.5)]],
    'order:sieve-first': ['arpeggio', [step('filter', 0.5), step('delay', 0.6)]],
    'order:sieve-last': ['arpeggio', [step('delay', 0.6), step('filter', 0.5)]],
  };
  const SOURCES = { voice: renderVoice, arpeggio: sources.renderArpeggio };

  const LOUDNESS = 0.6; // Spitze, auf die jedes Beispiel gebracht wird

  /** @returns {Promise<Float32Array[]>} ein oder zwei Kanäle */
  async function renderExample(name) {
    if (ORDERS[name]) {
      const [source, steps] = ORDERS[name];
      const channels = await renderThrough(await SOURCES[source](), steps);
      const peak = Math.max(...channels.map(peakOf));
      return channels.map((channel) => scaled(channel, LOUDNESS / peak));
    }
    const [voice, backing] = await Promise.all([TRICKS[name.slice('trick:'.length)](), sources.renderBacking()]);
    return [mix(scaled(voice, LOUDNESS / peakOf(voice)), scaled(backing, 0.8))];
  }

  window.Studio.renderExample = renderExample;
})();
