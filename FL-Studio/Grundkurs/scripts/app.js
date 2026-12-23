/* Verbindet Haus, Bretter, Klaviatur und Regler mit einem gemeinsamen Song. Es spielt immer nur eine Sache. */
(() => {
  'use strict';

  const { Studio } = window;
  const { houseSong, theory } = Studio;
  const { rooms, tracks, drums, kits, beats, arrangements, tasks, TEMPO, CLIPS, SONG_STEPS, LOOP_STEPS, STEPS_PER_BAR, BARS_PER_CLIP, MELODY_STEPS } = houseSong;
  const { MELODY_NOTES, progressions, nameOf } = theory;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = 'flkurs-v1';
  const ROOM_NAMES = rooms.map(({ name }) => name);

  /** Was die Teile der Seite spielen, als Liste offener Fenster. Das Haus selbst spielt, was dort offen ist. */
  const SCENES = {
    count: [],
    beat: ['browser', 'rack', 'mixer'],
    notes: ['browser', 'piano', 'mixer'],
    song: ROOM_NAMES,
  };

  /** Was man hört, sobald ein Fenster auf- oder zugeht. */
  const MESSAGES = {
    browser: ['Browser auf: Jetzt hat jede Spur einen richtigen Klang.', 'Browser zu: Ohne ausgesuchte Klänge piept alles.'],
    rack: ['Channel Rack auf: Die Steps bringen den Beat.', 'Channel Rack zu: Der Beat ist weg.'],
    piano: ['Piano Roll auf: Bass, Akkorde und Melodie sind da.', 'Piano Roll zu: keine Töne mehr, nur noch Schläge.'],
    playlist: ['Playlist auf: Aus der Schleife wird ein Song mit Anfang und Ende.', 'Playlist zu: Vier Takte drehen sich im Kreis.'],
    mixer: ['Mixer auf: Alles bekommt seine Lautstärke und etwas Raum.', 'Mixer zu: Die Melodie schreit, der Beat verschwindet.'],
  };
  const OVERVIEW = {
    all: 'Alle Fenster offen: So klingt der fertige Song.',
    none: 'Alles zu. Nur die Uhr am Giebel tickt.',
  };

  const store = Studio.createSongStore(STORAGE_KEY);
  let song = store.load();
  let open = new Set(ROOM_NAMES);
  /** Was läuft: 'house', ein Name aus SCENES, oder null. */
  let playing = null;
  let player = null;
  let hasClick = false;

  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createHouse({
      ...options,
      handlers: { onChange, onPlay: () => toggle('house'), onWindow: toggleWindow, onKit: setKit, onClip: toggleClip, onTempo: setTempo, onExport: showDoor },
    }),
    onFrame: follow,
    onLayout() {
      if (!view.device) return;
      view.device.setSong(song);
      view.device.setOpen(open);
      view.device.setPlaying(playing !== null);
    },
    isPlaying: () => playing !== null,
    onTogglePlay: () => toggle('house'),
  });

  /* ---------- Bedienteile ---------- */

  const flat = Studio.createFlatHouse(element('flat-house'), toggleWindow);
  const counting = Studio.createCounting(setTempo);
  const mix = Studio.createMixPanel({
    onLevel(track, value) { mix.reset(); change({ levels: { ...song.levels, [track]: value } }); },
    onReverb: (reverb) => change({ reverb }),
  });
  const stepBoard = Studio.createBoard(element('steps'), {
    rows: drums.map(({ label }) => ({ label, color: tracks[0].color })), columns: STEPS_PER_BAR,
    describe: (row, step) => `${drums[row].label}, Schritt ${step + 1}`,
    onPress(row, step) {
      const { name } = drums[row];
      change({ steps: { ...song.steps, [name]: song.steps[name].map((isOn, index) => (index === step ? !isOn : isOn)) } });
    },
  });
  const melodyBoard = Studio.createBoard(element('melody'), {
    rows: MELODY_NOTES.map((note) => ({ label: `${nameOf(note).english}${Math.floor(note / 12)}`, color: tracks[3].color })), columns: MELODY_STEPS,
    describe: (row, column) => `${nameOf(MELODY_NOTES[row]).english}, Achtel ${column + 1}`,
    onPress(row, column) {
      const isSame = song.melody[column] === row;
      if (!isSame) tap([MELODY_NOTES[row]]);
      change({ melody: song.melody.map((current, index) => (index === column ? (isSame ? null : row) : current)) });
    },
  });
  const clipBoard = Studio.createBoard(element('clips'), {
    rows: tracks, columns: CLIPS,
    describe: (row, clip) => `${tracks[row].label}, Takte ${clip * BARS_PER_CLIP + 1} und ${clip * BARS_PER_CLIP + 2}`,
    onPress: (row, clip) => toggleClip({ track: tracks[row].name, clip }),
  });
  Studio.createNoteLab(tap);

  const kitChips = Studio.createChips(element('kits'), Object.entries(kits).map(([name, { label }]) => ({ name, label })), ({ name }) => setKit(name));
  const progressionChips = Studio.createChips(element('progressions'), progressions, ({ name }) => change({ progression: name }));
  Studio.createChips(element('beats'), beats, (beat) => change({ steps: houseSong.toSteps(beat) }));
  Studio.createChips(element('arrangements'), arrangements, (arrangement) => change({ clips: houseSong.readClips(arrangement) }));
  const windowChips = Studio.createChips(element('windows'), rooms.map(({ name, title }) => ({ name, label: title })), ({ name }) => toggleWindow(name));
  const taskItems = tasks.map(({ label, text }) => {
    const item = document.createElement('li');
    item.innerHTML = `<b>${label}</b><span>${text}</span><i></i>`;
    element('beat-tasks').append(item);
    return item;
  });
  const startButtons = Array.from({ length: CLIPS }, (_, clip) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = clip * BARS_PER_CLIP + 1;
    button.setAttribute('aria-label', `Ab Takt ${clip * BARS_PER_CLIP + 1} abspielen`);
    button.addEventListener('click', () => play('song', clip * BARS_PER_CLIP * STEPS_PER_BAR));
    element('starts').append(button);
    return button;
  });

  /* ---------- Song ändern ---------- */

  function change(changes) {
    song = { ...song, ...changes };
    store.save(song);
    applySound();
    render();
  }

  function setTempo(tempo) { change({ tempo }); }
  function setKit(kit) {
    change({ kit });
    if (playing === null) tap([72]);
  }

  function toggleClip({ track, clip }) {
    change({ clips: { ...song.clips, [track]: song.clips[track].map((isOn, index) => (index === clip ? !isOn : isOn)) } });
  }

  function rollMelody() {
    // Kleine Schritte und Pausen auf unbetonten Achteln, dann klingt auch Zufall nach Absicht.
    let row = Math.floor(Math.random() * MELODY_NOTES.length);
    const motif = Array.from({ length: MELODY_STEPS / 2 }, (_, index) => {
      if (Math.random() < (index % 2 ? 0.6 : 0.2)) return null;
      row = Math.min(Math.max(row + Math.floor(Math.random() * 5) - 2, 0), MELODY_NOTES.length - 1);
      return row;
    });
    const answer = motif.map((value, index) => (value === null || index < 4 ? value : Math.min(value + 1, MELODY_NOTES.length - 1)));
    change({ melody: [...motif, ...answer] });
  }

  /* ---------- Fenster ---------- */

  function setOpen(names, message) {
    open = new Set(names);
    element('now').textContent = message;
    applySound();
    render();
  }

  function toggleWindow(name) {
    const isOpen = open.has(name);
    const names = isOpen ? [...open].filter((entry) => entry !== name) : [...open, name];
    const overview = names.length === ROOM_NAMES.length ? OVERVIEW.all : (names.length ? null : OVERVIEW.none);
    setOpen(names, overview ?? MESSAGES[name][isOpen ? 1 : 0]);
  }

  function showDoor() {
    view.device?.deliver();
    element('now').textContent = 'Hier kommt der fertige Song heraus. Deinen eigenen nimmst du unten bei „Export“ mit.';
    view.wake();
  }

  /* ---------- Anzeige ---------- */

  const press = (chips, active) => chips.forEach(({ name, chip }) => chip.setAttribute('aria-pressed', String(active(name))));

  function render() {
    flat.show(song, open);
    counting.showTempo(song.tempo);
    mix.show(song);
    stepBoard.show((row, step) => song.steps[drums[row].name][step]);
    melodyBoard.show((row, column) => song.melody[column] === row);
    clipBoard.show((row, clip) => song.clips[tracks[row].name][clip]);
    press(kitChips, (name) => name === song.kit);
    press(progressionChips, (name) => name === song.progression);
    press(windowChips, (name) => open.has(name));
    taskItems.forEach((item, index) => {
      const isSolved = tasks[index].isSolved(song.steps);
      item.classList.toggle('is-solved', isSolved);
      item.lastChild.textContent = isSolved ? 'sitzt' : 'offen';
    });
    all('[data-tempo]').forEach((input) => { input.value = song.tempo; });
    all('[data-tempo-value]').forEach((output) => { output.textContent = `${song.tempo} BPM`; });
    element('song-length').textContent = `16 Takte, ${Math.round(houseSong.lengthOf(song))} Sekunden`;
    view.device?.setSong(song);
    view.device?.setOpen(open);
    view.wake();
  }

  function renderPlaying() {
    view.device?.setPlaying(playing !== null);
    if (playing === null) showPlace(null);
    all('[data-play]').forEach((button) => {
      const isActive = button.dataset.play === playing;
      button.setAttribute('aria-pressed', String(isActive));
      button.textContent = isActive ? 'Stopp' : button.dataset.idle;
    });
    view.wake();
  }

  function showPlace(place) {
    flat.showPlace(place);
    counting.showStep(place === null ? null : place % STEPS_PER_BAR);
    stepBoard.markColumn(place === null || !isAudible('rack') ? null : place % STEPS_PER_BAR);
    melodyBoard.markColumn(place === null || !isAudible('piano') ? null : Math.floor(place / 2) % MELODY_STEPS);
    clipBoard.markColumn(place === null || !isAudible('playlist') ? null : houseSong.clipAt(place));
  }

  /* ---------- Spielen ---------- */

  const audibleWindows = () => (playing in SCENES ? new Set(SCENES[playing]) : open);
  const isAudible = (name) => audibleWindows().has(name);

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht der Kontext beim ersten Druck. */
  function ensurePlayer() {
    player ??= Studio.createHousePlayer(() => {
      const windows = audibleWindows();
      const isSilent = !windows.has('rack') && !windows.has('piano');
      return { song, open: windows, hasClick: hasClick || isSilent };
    });
    return player;
  }

  function applySound() { player?.apply(song, playing === null || isAudible('mixer')); }

  function play(kind, from = 0) {
    ensurePlayer();
    playing = kind;
    mix.reset();
    applySound();
    player.play(from);
    renderPlaying();
  }

  function stop() {
    player?.stop();
    playing = null;
    applySound();
    renderPlaying();
  }

  function toggle(kind) {
    if (playing === kind) stop();
    else play(kind);
  }

  /** Spielt Töne zum Ausprobieren mit dem Klang der Melodie. */
  function tap(notes) {
    ensurePlayer();
    applySound();
    player.tap(kits[song.kit].voices.melody[0], notes);
  }

  function follow() {
    if (playing === null) return;
    const due = player.clock.takeDue();
    due.forEach((step) => {
      view.device?.showStep(step);
      showPlace(step.place);
    });
    if (due.length) startPlace = due.at(-1).place - due.at(-1).position;
    const length = isAudible('playlist') ? SONG_STEPS : LOOP_STEPS;
    const place = startPlace + player.clock.currentPosition();
    view.device?.setPosition(((place % length) + length) % length);
    view.device?.setClipping(mix.showPeak(player.readPeak()));
  }
  let startPlace = 0;

  /* ---------- Export ---------- */

  function saveFile(blob, name) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  async function exportSong() {
    const button = element('export');
    button.disabled = true;
    element('export-text').textContent = 'Das Haus packt ein …';
    try {
      const recording = await Studio.renderSong(song);
      const file = Studio.toWavFile(recording);
      saveFile(file, 'mein-erster-song.wav');
      const megabytes = (file.size / 1e6).toLocaleString('de', { maximumFractionDigits: 1 });
      element('export-text').textContent = `Fertig: mein-erster-song.wav, ${Math.round(recording.duration)} Sekunden, ${megabytes} MB. Sie liegt dort, wo dein Browser Downloads ablegt.`;
      view.device?.deliver();
      view.wake();
    } catch (error) {
      console.error('Export fehlgeschlagen', error);
      element('export-text').textContent = 'Das hat nicht geklappt. Schließ andere Tabs und versuch es noch einmal.';
    } finally {
      button.disabled = false;
    }
  }

  /* ---------- Start ---------- */

  function handleKey(event) {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input, select')) return;
    const room = rooms.find(({ key }) => key === event.key);
    if (room) toggleWindow(room.name);
  }

  all('[data-tempo]').forEach((input) => {
    Object.assign(input, TEMPO);
    input.addEventListener('input', () => setTempo(Number(input.value)));
  });
  all('[data-play]').forEach((button) => button.addEventListener('click', () => toggle(button.dataset.play)));
  element('all-open').addEventListener('click', () => setOpen(ROOM_NAMES, OVERVIEW.all));
  element('all-closed').addEventListener('click', () => setOpen([], OVERVIEW.none));
  element('click').addEventListener('change', ({ target }) => { hasClick = target.checked; });
  element('roll').addEventListener('click', rollMelody);
  element('clear-melody').addEventListener('click', () => change({ melody: song.melody.map(() => null) }));
  element('export').addEventListener('click', exportSong);
  document.addEventListener('keydown', handleKey);

  Studio.setupCourse({ folder: 'Grundkurs', checksKey: STORAGE_KEY });
  setOpen(ROOM_NAMES, OVERVIEW.all);
  renderPlaying();
  view.start();
  Studio.app = {
    get song() { return song; }, get open() { return open; }, get playing() { return playing; }, get player() { return player; }, get device() { return view.device; },
    change, toggleWindow, setOpen, play, stop, exportSong, startButtons,
  };
})();
