/* Häkchen an den Bauschritten. */
(() => {
  'use strict';

  const STORAGE_KEY = 'flgenre-v1';
  const { kits, storage } = window.Studio;

  function createKitProgress() {
    const saved = storage.read(STORAGE_KEY);
    const done = Object.fromEntries(Object.keys(kits).map((name) => [name, { ...saved.done?.[name] }]));
    let current = kits[saved.p] ? saved.p : null;

    const write = () => storage.write(STORAGE_KEY, { p: current, done });

    return {
      /** Zuletzt gewählter Bausatz, oder `null` beim ersten Besuch. */
      lastKit: () => current,
      setLastKit(name) { current = name; write(); },
      isDone: (kit, step) => Boolean(done[kit][step]),
      setDone(kit, step, value) { done[kit][step] = value; write(); },
      countDone: (kit) => kits[kit].steps.filter((_, step) => done[kit][step]).length,
      /** Erster offener Schritt, oder der letzte, wenn alles erledigt ist. */
      nextStep(kit) {
        const open = kits[kit].steps.findIndex((_, step) => !done[kit][step]);
        return open < 0 ? kits[kit].steps.length - 1 : open;
      },
    };
  }

  window.Studio.createKitProgress = createKitProgress;
})();
