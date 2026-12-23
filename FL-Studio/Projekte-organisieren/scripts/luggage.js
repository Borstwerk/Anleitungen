/*
 * Was zum Song gehört, wo es liegt und was davon eine Reise übersteht.
 * Die Projektdatei kennt Noten und Einstellungen. Von Samples merkt sie sich nur die Adresse.
 */
(() => {
  'use strict';

  const STEPS_PER_BAR = 16;
  const LOOP_STEPS = 4 * STEPS_PER_BAR;
  const TEMPO = 112;

  /** `address` ist der Ort, an dem FL Studio nachsieht. */
  const items = [
    { name: 'drums', label: 'Drum-Samples', short: 'Drums', address: 'Downloads', color: '#d9423f' },
    { name: 'choir', label: 'Chor-Loop', short: 'Chor', address: 'USB-Stick', color: '#8fbcd6' },
    { name: 'voice', label: 'Gesangsaufnahme', short: 'Gesang', address: 'Aufnahmen', color: '#a9d6bf' },
    { name: 'plugin', label: 'Fremdes Plugin', short: 'Plugin', address: 'Plugins', color: '#7fae5a', isFixed: true },
  ];
  const packable = items.filter(({ isFixed }) => !isFixed).map(({ name }) => name);

  /** Drei Reisen. `keeps` nennt, was auch ohne Einpacken noch an seiner Adresse liegt. */
  const trips = [
    { name: 'cleanup', label: 'Downloads ausmisten', sign: 'Zwei Monate später', keeps: () => ['voice', 'plugin'] },
    { name: 'computer', label: 'Anderer Computer', sign: 'Anderer Computer', keeps: ({ isInstalled }) => (isInstalled ? ['plugin'] : []) },
    { name: 'trial', label: 'Testversion, morgen', sign: 'Testversion, morgen', keeps: () => [], isLocked: true },
  ];
  const HOME_SIGN = 'Zuhause';
  const findTrip = (name) => trips.find((trip) => trip.name === name);

  const createTravel = () => ({ packed: [], hasExport: false, isInstalled: false, trip: null });

  /** @returns {{ alive: Set<string>, missing: object[], isLocked: boolean, isRecording: boolean }} was am Ziel ankommt */
  function arrive(travel) {
    const trip = findTrip(travel.trip);
    if (!trip) return { alive: new Set(items.map(({ name }) => name)), missing: [], isLocked: false, isRecording: false };
    const alive = new Set([...trip.keeps(travel), ...travel.packed]);
    const isLocked = Boolean(trip.isLocked);
    return { alive, missing: isLocked ? [] : items.filter(({ name }) => !alive.has(name)), isLocked, isRecording: isLocked && travel.hasExport };
  }

  const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} und ${names.at(-1)}`);

  function describe(travel) {
    const { missing, isRecording } = arrive(travel);
    const names = list(missing.map(({ short }) => short));
    const verb = missing.length === 1 ? 'fehlt' : 'fehlen';
    if (travel.trip === null) {
      return travel.packed.length === packable.length
        ? 'Eingepackt. Zuhause hörst du davon nichts, erst unterwegs.'
        : 'Zuhause klingt alles, auch was nicht im Koffer liegt. Das ist die Falle.';
    }
    if (travel.trip === 'trial') {
      return isRecording
        ? 'Der Koffer bleibt zu. Die WAV im Handgepäck klingt trotzdem komplett.'
        : 'Zugeschnappt. Gespeichert ist alles, öffnen kannst du es erst nach dem Kauf.';
    }
    if (!missing.length) return 'Alles da. Der Song klingt wie zuhause.';
    const isOnlyPlugin = missing.length === 1 && missing[0].name === 'plugin';
    if (isOnlyPlugin) return 'Nur das Plugin fehlt. Es passt in keinen Koffer, du musst es dort installieren.';
    return travel.trip === 'cleanup'
      ? `Downloads leer, Stick verliehen: ${names} ${verb}.`
      : `Neuer Computer, leere Adressen: ${names} ${verb}.`;
  }

  /* ---------- Der Song: vier Takte, jede Stimme gehört zu einem Gepäckstück ---------- */

  const CHORDS = [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]]; // Am, F, C, G
  const ROOTS = [33, 29, 36, 31];
  const BASS_STEPS = [0, 3, 6, 10, 12];
  const PIANO_STEPS = [0, 6, 12];
  const VOICE = { 0: 69, 3: 72, 6: 71, 16: 69, 19: 67, 22: 65, 32: 67, 35: 72, 38: 76, 48: 74, 51: 71, 54: 67 };
  const BELLS = [81, 84, 88, 84];

  /** @returns {{ item: string, voice, trim, velocity, length, notes }[]} Töne eines Sechzehntels, `length` in Schritten */
  function planStep(place) {
    const step = place % STEPS_PER_BAR;
    const bar = Math.floor(place / STEPS_PER_BAR) % CHORDS.length;
    const sounds = [];
    const add = (item, voice, trim, details = {}) => sounds.push({ item, voice, trim, velocity: 0.8, length: 1, notes: [], ...details });
    if (step % 4 === 0) add('drums', 'kick', 0.58);
    if (step % 8 === 4) add('drums', 'clap', 0.56);
    if (step % 4 === 2) add('drums', 'hat', 0.55);
    if (BASS_STEPS.includes(step)) add('project', 'bass', 0.46, { notes: [ROOTS[bar]], length: 2 });
    if (PIANO_STEPS.includes(step)) add('project', 'piano', 0.74, { notes: CHORDS[bar], length: 4 });
    if (step === 0) add('choir', 'choir', 0.7, { notes: CHORDS[bar].map((note) => note + 12), length: 15 });
    if (VOICE[place % LOOP_STEPS]) add('voice', 'chop', 1.02, { notes: [VOICE[place % LOOP_STEPS]], length: 2.6 });
    if (step % 4 === 3 || step === 14) add('plugin', 'bell', 0.9, { notes: [BELLS[(place + bar) % BELLS.length]], length: 2 });
    return sounds;
  }

  window.Studio.luggage = { items, packable, trips, HOME_SIGN, findTrip, createTravel, arrive, describe, planStep, LOOP_STEPS, STEPS_PER_BAR, TEMPO };
})();
