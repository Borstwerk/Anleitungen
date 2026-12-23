/* Merkt sich die Mischung. */
(() => {
  'use strict';

  const { tracks, limits, mixes, copyMix, storage } = window.Studio;

  const inRange = (value, { min, max }, fallback) => (Number.isFinite(value) ? Math.min(Math.max(value, min), max) : fallback);

  function fromStored({ mix, mute = {}, solo = {} }) {
    const result = copyMix(mixes.chaos);
    tracks.forEach(({ name }) => {
      const { v, p, lc, cp, sd } = mix[name] ?? {};
      const settings = result[name];
      Object.assign(settings, {
        level: inRange(v, limits.level, settings.level), pan: inRange(p, limits.pan, settings.pan), send: inRange(sd, limits.send, settings.send),
        hasLowCut: Boolean(lc), isCompressed: Boolean(cp), isMuted: Boolean(mute[name]), isSolo: Boolean(solo[name]),
      });
    });
    const { v, mono, lim, drive } = mix.M ?? {};
    Object.assign(result.master, { level: inRange(v, limits.master, 0), drive: inRange(drive, limits.drive, 0), isMono: Boolean(mono), isLimited: Boolean(lim) });
    return result;
  }

  function toStored({ master, ...channels }) {
    const pick = (read) => Object.fromEntries(Object.entries(channels).map(([name, settings]) => [name, read(settings)]));
    return {
      mix: {
        ...pick(({ level, pan, send, hasLowCut, isCompressed }) => ({ v: level, p: pan, sd: send, lc: Number(hasLowCut), cp: Number(isCompressed) })),
        M: { v: master.level, mono: Number(master.isMono), lim: Number(master.isLimited), drive: master.drive },
      },
      mute: pick(({ isMuted }) => isMuted),
      solo: pick(({ isSolo }) => isSolo),
    };
  }

  function createMixStore(storageKey) {
    return {
      load() {
        const stored = storage.read(storageKey);
        return stored.mix ? fromStored(stored) : copyMix(mixes.chaos);
      },
      save: (mix) => storage.write(storageKey, toStored(mix)),
    };
  }

  window.Studio.createMixStore = createMixStore;
})();
