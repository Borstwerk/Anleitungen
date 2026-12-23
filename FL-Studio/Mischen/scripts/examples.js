/* Hörvergleiche. Zusammengehörige Fassungen sind gleich laut, sonst gewinnt immer die lautere. */
(() => {
  'use strict';

  const { mixes, copyMix, renderMix, stems, loudness, tracks } = window.Studio;
  const { render, filter, scaled } = window.Studio.singer;
  const { RATE, LENGTH, kickTimes } = stems;

  const COMPARE_AT = -19; // LUFS
  const STREAMING = -14; // LUFS, darauf gleicht Spotify an
  const DUCK = { depth: 0.8, hold: 0.05, release: 0.22 };

  /** Aufgeräumte Mischung mit einzelnen Änderungen je Spur. */
  function tidyWith(changes) {
    const mix = copyMix(mixes.tidy);
    mix.master = { ...mix.master, isLimited: false, drive: 0 };
    Object.entries(changes).forEach(([name, settings]) => Object.assign(mix[name], settings));
    return mix;
  }

  const forAll = (settings) => Object.fromEntries(tracks.map(({ name }) => [name, settings]));

  /** Hats und Akkorde etwas lauter als im Vorschlag, damit der Schlamm darunter auffällt. */
  const withLowCuts = (hasLowCut) => ({ clap: { hasLowCut }, hat: { hasLowCut, level: -6 }, pad: { hasLowCut, level: -3 }, lead: { hasLowCut } });

  /** Drückt eine Spur bei jeder Kick kurz weg, wie ein Kompressor mit Sidechain. */
  const duck = (samples) => samples.map((value, index) => {
    const time = index / RATE;
    const since = time - (kickTimes.findLast((kick) => kick <= time) ?? -1);
    const recovery = Math.min(Math.max((since - DUCK.hold) / DUCK.release, 0), 1);
    return value * (1 - DUCK.depth * (1 - recovery));
  });

  /** Unechte Breite: Die rechte Seite ist die umgedrehte linke. In Mono löscht sie sich aus. */
  async function renderFakeWidth(all, isMono) {
    const rest = await renderMix(all, tidyWith({ pad: { isMuted: true } }));
    const wide = scaled(all.pad, 0.24);
    const [left, right] = rest.map((samples, side) => samples.map((value, index) => value + (side ? -1 : 1) * wide[index]));
    const middle = left.map((value, index) => (value + right[index]) / 2);
    return isMono ? [middle, middle] : [left, right];
  }

  const EXAMPLES = {
    'lowcut:off': (all) => renderMix(all, tidyWith(withLowCuts(false))),
    'lowcut:on': (all) => renderMix(all, tidyWith(withLowCuts(true))),
    'compressor:off': (all) => renderMix(all, tidyWith({ lead: { isCompressed: false, level: -4 } })),
    'compressor:on': (all) => renderMix(all, tidyWith({})),
    'sidechain:off': (all) => renderMix(all, tidyWith({ bass: { level: -2 }, lead: { isMuted: true } })),
    'sidechain:on': (all) => renderMix({ ...all, bass: duck(all.bass) }, tidyWith({ bass: { level: -2 }, lead: { isMuted: true } })),
    'hall:dry': (all) => renderMix(all, tidyWith(forAll({ send: 0 })), 2),
    'hall:some': (all) => renderMix(all, tidyWith({}), 2),
    'hall:flood': (all) => renderMix(all, tidyWith(forAll({ send: 90 })), 2),
    'mono:wide': (all) => renderFakeWidth(all, false),
    'mono:sum': (all) => renderFakeWidth(all, true),
  };

  /** Ausschnitte des Hörbereichs, Grenzen in Hertz. */
  const bands = [
    { name: 'sub', label: 'Subbass', from: 20, to: 60 }, { name: 'bass', label: 'Bass', from: 60, to: 250 },
    { name: 'low', label: 'Tiefe Mitten', from: 250, to: 800 }, { name: 'mid', label: 'Mitten', from: 800, to: 2500 },
    { name: 'presence', label: 'Präsenz', from: 2500, to: 6000 }, { name: 'air', label: 'Höhen', from: 6000, to: 20000 },
  ];

  async function renderBand(all, name) {
    const { from, to } = bands.find((band) => band.name === name);
    const [left, right] = await renderMix(all, tidyWith({}));
    const cut = (samples) => render(LENGTH, (context, destination) => {
      const source = context.createBufferSource();
      source.buffer = window.Studio.toAudioBuffer(context, [samples], RATE);
      // Je zwei Filter hintereinander, damit die Nachbarbereiche wirklich verschwinden.
      const low = filter(context, 'lowpass', to, 0, filter(context, 'lowpass', to, 0, destination));
      source.connect(filter(context, 'highpass', from, 0, filter(context, 'highpass', from, 0, low)));
      source.start();
    });
    return Promise.all([cut(left), cut(right)]);
  }

  /** Zwei Master derselben Mischung: einer mit Luft, einer an die Wand gefahren. */
  function renderMasters(all) {
    const withDrive = (drive) => renderMix(all, tidyWith({ master: { isLimited: true, drive } }));
    return Promise.all([withDrive(2), withDrive(12)]);
  }

  /** @param {string} name Gruppe und Fassung, etwa 'lowcut:on' oder 'band:sub' */
  async function renderExample(all, name) {
    const [group, version] = name.split(':');
    if (group === 'band') return loudness.normalize(await renderBand(all, version), RATE, COMPARE_AT);
    if (group === 'trap') {
      const mix = loudness.normalize(await renderMix(all, tidyWith({})), RATE, COMPARE_AT);
      return version === 'b' ? mix.map((samples) => scaled(samples, loudness.toFactor(3))) : mix;
    }
    return loudness.normalize(await EXAMPLES[name](all), RATE, COMPARE_AT);
  }

  Object.assign(window.Studio, { renderExample, renderMasters, frequencyBands: bands, STREAMING_LOUDNESS: STREAMING });
})();
