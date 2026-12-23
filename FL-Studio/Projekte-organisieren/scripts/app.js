/* Verbindet Koffer, Musik und Labore. */
(() => {
  'use strict';

  const { Studio } = window;
  const { luggage } = Studio;
  const { items, packable, trips } = luggage;
  const element = (id) => document.getElementById(id);

  const STORAGE_KEY = 'florg-v1';
  const ALL_PARTS = new Set(['project', ...items.map(({ name }) => name)]);
  const SILENCE = new Set();
  const MESSAGES = {
    project: 'Die Projektdatei ist immer dabei. Noten und Einstellungen stehen drin, von Samples nur die Adresse.',
    plugin: 'Fremde Plugins passen in keinen Koffer. Du musst sie am Ziel installieren.',
    away: 'Hier gibt es nichts mehr einzupacken. Fahr erst zurück nach Hause.',
    travelling: 'Unterwegs …',
    exported: 'Eine WAV ist fertiger Klang. Die spielt jedes Gerät, auch ohne FL Studio.',
  };

  const store = Studio.createProjectStore(STORAGE_KEY);
  let travel = store.loadTravel();
  let songName = store.loadName();
  let isTravelling = false;
  let arrivalTimer = null;
  let lastTrip = 'computer';
  let isPlaying = false;
  let player = null;

  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createSuitcaseDevice({
      ...options,
      handlers: {
        onChange, onPlay: togglePlay, onItem: toggleItem, onProject: () => say(MESSAGES.project),
        onTravel: () => go(travel.trip ? null : lastTrip), onExport: () => setExport(!travel.hasExport),
      },
    }),
    onFrame: follow,
    onLayout() {
      if (!view.device) return;
      view.device.setTravel(travel);
      view.device.setPlaying(isPlaying);
      showTitle();
    },
    isPlaying: () => isPlaying,
    onTogglePlay: togglePlay,
  });

  const flat = Studio.createFlatCase(element('flat-case'), toggleItem);
  const itemChips = Studio.createChips(element('items'), items, ({ name }) => toggleItem(name));
  const tripChips = Studio.createChips(element('trips'), trips, ({ name }) => go(name));

  /* ---------- Packen und reisen ---------- */

  function change(changes, message) {
    travel = { ...travel, ...changes };
    store.saveTravel(travel);
    render();
    if (!isTravelling) say(message ?? luggage.describe(travel));
  }

  const isAllPacked = () => travel.packed.length === packable.length;

  function toggleItem(name) {
    if (isTravelling) return;
    if (travel.trip) {
      say(MESSAGES.away);
      return;
    }
    if (!packable.includes(name)) {
      say(MESSAGES[name]);
      return;
    }
    const isPacked = travel.packed.includes(name);
    change({ packed: isPacked ? travel.packed.filter((entry) => entry !== name) : [...travel.packed, name] });
  }

  function setExport(hasExport) { change({ hasExport }, hasExport && !travel.trip ? MESSAGES.exported : null); }

  /** @param {string | null} trip Ziel, null führt nach Hause */
  function go(trip) {
    if (isTravelling || trip === travel.trip) return;
    lastTrip = trip ?? lastTrip;
    travel = { ...travel, trip };
    // In der flachen Ansicht und bei reduzierter Bewegung gibt es nichts abzuwarten.
    const duration = document.body.classList.contains('is-flat') ? 0 : (view.device?.travelTime ?? 0);
    isTravelling = duration > 0;
    if (isTravelling) {
      player?.hush();
      say(MESSAGES.travelling);
    }
    render();
    clearTimeout(arrivalTimer);
    arrivalTimer = setTimeout(() => {
      isTravelling = false;
      render();
      say(luggage.describe(travel));
    }, duration * 1000);
  }

  /* ---------- Anzeige ---------- */

  function say(text) { element('now').textContent = text; }

  function render() {
    const isAway = travel.trip !== null;
    flat.show(travel);
    itemChips.forEach(({ name, chip }) => {
      chip.setAttribute('aria-pressed', String(travel.packed.includes(name)));
      chip.disabled = isAway;
    });
    tripChips.forEach(({ name, chip }) => {
      chip.setAttribute('aria-pressed', String(name === travel.trip));
      chip.disabled = isTravelling;
    });
    element('go-home').hidden = !isAway;
    element('pack-all').hidden = isAway;
    element('pack-all').textContent = isAllPacked() ? 'Alles auspacken' : 'Alles einpacken';
    element('has-export').checked = travel.hasExport;
    element('has-export').disabled = isAway;
    element('is-installed').checked = travel.isInstalled;
    view.device?.setTravel(travel);
    view.wake();
  }

  /* ---------- Spielen ---------- */

  function audibleParts() {
    const { alive, isLocked, isRecording } = luggage.arrive(travel);
    if (isRecording) return ALL_PARTS;
    return isLocked ? SILENCE : new Set(['project', ...alive]);
  }

  function togglePlay() {
    // Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht der Spieler beim ersten Druck.
    player ??= Studio.createCasePlayer(() => ({ alive: audibleParts(), isTravelling }));
    isPlaying = !isPlaying;
    if (isPlaying) player.play(); else player.stop();
    element('play').textContent = isPlaying ? 'Stopp' : 'Abspielen';
    element('play').setAttribute('aria-pressed', String(isPlaying));
    if (!isPlaying) flat.showStep([]);
    view.device?.setPlaying(isPlaying);
    view.wake();
  }

  function follow() {
    if (!isPlaying) return;
    player.clock.takeDue().forEach((step) => {
      view.device?.showStep(step);
      flat.showStep(step.sounds);
    });
  }

  function handleKey(event) {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input, select')) return;
    const item = items[Number(event.key) - 1];
    if (item) toggleItem(item.name);
  }

  /* ---------- Start ---------- */

  function showTitle() {
    view.device?.setTitle(songName.title.trim() || 'Projekt');
    view.wake();
  }

  Studio.createNameLab(songName, (name) => {
    songName = name;
    store.saveName(name);
    showTitle();
  });
  Studio.createPluginLab();
  Studio.createBackupLab();
  Studio.createExportList(store.loadPlans(), store.savePlans);

  element('play').addEventListener('click', togglePlay);
  element('pack-all').addEventListener('click', () => change({ packed: isAllPacked() ? [] : [...packable] }));
  element('go-home').addEventListener('click', () => go(null));
  element('has-export').addEventListener('change', ({ target }) => setExport(target.checked));
  element('is-installed').addEventListener('change', ({ target }) => change({ isInstalled: target.checked }));
  document.addEventListener('keydown', handleKey);

  Studio.setupCourse({ folder: 'Projekte-organisieren', checksKey: STORAGE_KEY });
  render();
  say(luggage.describe(travel));
  view.start();
  Studio.app = {
    get travel() { return travel; }, get isPlaying() { return isPlaying; }, get isTravelling() { return isTravelling; }, get device() { return view.device; }, get player() { return player; },
    audibleParts, toggleItem, go, change, togglePlay,
  };
})();
