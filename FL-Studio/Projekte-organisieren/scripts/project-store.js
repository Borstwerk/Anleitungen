/* Merkt sich Gepäck, Namensschema und Export-Wünsche. */
(() => {
  'use strict';

  const { storage, luggage } = window.Studio;
  const { packable, createTravel } = luggage;

  const isText = (value) => typeof value === 'string';

  /** Übernimmt nur, was zur Form passt. */
  function repairTravel(saved) {
    const travel = createTravel();
    if (Array.isArray(saved?.packed)) travel.packed = packable.filter((name) => saved.packed.includes(name));
    travel.hasExport = saved?.hasExport === true;
    travel.isInstalled = saved?.isInstalled === true;
    return travel; // Die Reise selbst beginnt immer zuhause.
  }

  /** Im Speicher steht `n` für Titel, `i` für Zusatz, `o` für Reihenfolge und `s` für Stand. */
  const repairName = (saved) => ({
    title: isText(saved?.n) ? saved.n : 'Sommernacht',
    info: isText(saved?.i) ? saved.i : '112 Am',
    order: saved?.o === 'd' ? 'date' : 'title',
    stage: isText(saved?.s) ? saved.s : '',
  });

  window.Studio.createProjectStore = (key) => ({
    loadTravel: () => repairTravel(storage.read(key).luggage),
    saveTravel: ({ packed, hasExport, isInstalled }) => storage.write(key, { luggage: { packed, hasExport, isInstalled } }),
    loadName: () => repairName(storage.read(key).g),
    saveName: ({ title, info, order, stage }) => storage.write(key, { g: { n: title, i: info, o: order === 'date' ? 'd' : 'n', s: stage } }),
    loadPlans: () => ({ trial: true, ...storage.read(key).pk }),
    savePlans: (plans) => storage.write(key, { pk: plans }),
  });
})();
