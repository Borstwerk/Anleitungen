/*
 * Berechnet die acht Teile einzeln, als Schleifen von vier Takten im selben Tempo.
 * Hier wird nichts getrennt: Die Teile entstehen schon einzeln, deshalb sind sie sauberer als in jedem DJ-Programm.
 */
(() => {
  'use strict';

  const { tracks, playBlock, renderPiece, RENDER_RATE: RATE, sing, stemParts } = window.Studio;

  const TEMPO = tracks.a.tempo; // beide Songs laufen im Tempo von A
  const BEATS = 16;
  const TAIL = 1.5 * RATE; // Nachklang
  const LEAD = 0.1 * RATE; // Vorlauf für die Stimme
  const LEVELS_PER_BEAT = 16;
  const LOUDNESS = { drums: 0.105, bass: 0.1, music: 0.062, vocals: 0.088 }; // Effektivwert je Teil
  const LAYERS = { drums: null, bass: ['bass'], music: ['chords', 'pad'] };
  /** Die Melodien aus den Songs, hier gesungen. `shift` rückt sie in die Lage der Stimme. */
  const SINGERS = { a: { shift: -12, mouth: 1, vowels: 'aoaeaoie' }, b: { shift: -12, mouth: 1.18, vowels: 'oaeoai' } };

  const length = Math.round(((BEATS * 60) / TEMPO) * RATE);
  const stepTime = 60 / TEMPO / 4;

  async function renderVocals(side) {
    const { shift, mouth, vowels } = SINGERS[side];
    const context = new OfflineAudioContext(2, LEAD + length + TAIL, RATE);
    sing(context, tracks[side].melody.notes.map(([place, note, steps], index) => ({
      time: LEAD / RATE + place * stepTime, note: note + shift, duration: steps * stepTime, vowel: vowels[index % vowels.length],
    })), { mouth });
    const rendered = await context.startRendering();
    return [0, 1].map((channel) => rendered.getChannelData(channel).subarray(LEAD));
  }

  function renderInstruments(side, kind) {
    const track = tracks[side];
    const block = { ...track, tempo: TEMPO, layers: [LAYERS[kind] ?? Object.keys(track.drums)] };
    return renderPiece({ tempo: TEMPO, length, tail: TAIL }, (synth) => playBlock(synth, block, 0, 0));
  }

  /** Was über das Ende hinausklingt, gehört an den Anfang der Schleife. */
  function closeLoop(whole) {
    const loop = whole.slice(0, length);
    whole.subarray(length).forEach((value, index) => { loop[index % length] += value; });
    return loop;
  }

  function setLoudness(channels, target) {
    const energy = channels.reduce((sum, samples) => samples.reduce((part, value) => part + value * value, sum), 0);
    const gain = target / Math.sqrt(energy / (channels.length * length));
    channels.forEach((samples) => samples.forEach((value, index) => { samples[index] = value * gain; }));
  }

  /** Lautstärke im Verlauf von 0 bis 1, damit sich die Figuren zur Musik bewegen. */
  function measureLevels([left]) {
    const count = BEATS * LEVELS_PER_BEAT;
    const size = left.length / count;
    const levels = Array.from({ length: count }, (_, column) => {
      let sum = 0;
      const from = Math.floor(column * size);
      const to = Math.floor((column + 1) * size);
      for (let i = from; i < to; i++) sum += left[i] * left[i];
      return Math.sqrt(sum / (to - from));
    });
    const loudest = Math.max(...levels);
    return levels.map((value) => value / loudest);
  }

  /** @returns {Promise<Map<string, { channels: Float32Array[], levels: number[] }>>} */
  async function renderStems() {
    const loops = await Promise.all(stemParts.parts.map(async ({ id, side, kind }) => {
      const channels = (await (kind === 'vocals' ? renderVocals(side) : renderInstruments(side, kind))).map(closeLoop);
      setLoudness(channels, LOUDNESS[kind]);
      return [id, { channels, levels: measureLevels(channels) }];
    }));
    return new Map(loops);
  }

  Object.assign(window.Studio, { renderStems, STEMS: { tempo: TEMPO, beats: BEATS, rate: RATE, levelsPerBeat: LEVELS_PER_BEAT } });
})();
