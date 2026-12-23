/* Verbindet Tonart, Akkordfolge und Melodie mit Selbstspielklavier, Labor und Klang. */
(() => {
  'use strict';

  const { Studio } = window;
  const { harmony, progressions, arrangement, demos, storage, melody: melodyRules } = Studio;
  const { LENGTH } = melodyRules;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = 'fl-akkorde-lab-v1';
  const TEMPO_RANGE = { min: 60, max: 150 };
  const PIANO_RANGE = { lowest: 48, octaves: 3 };
  const SCALE_RANGE = { lowest: 60, octaves: 2 };
  const HAND_HOLD_MS = 1100;
  const DEMO_TEMPO = 88;

  const VOICES = {
    chords: { voice: 'piano', velocity: 0.75 },
    bass: { voice: 'bass', velocity: 0.7 },
    melody: { voice: 'lead', velocity: 0.8 },
  };

  const pianoRange = Studio.createKeyRange(PIANO_RANGE.lowest, PIANO_RANGE.octaves);
  const NOTE_LIMIT = PIANO_RANGE.lowest + PIANO_RANGE.octaves * 12;

  let settings = readSaved() ?? createSettings('major', progressions.major[0]);
  let song = composeSong(settings);
  let audio = null;
  let hand = { notes: [] }; // von Hand angeschlagen, dazu `color` und `timer`
  let activeDemo = { name: null, timer: null };
  let shownBar = null;

  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createPianola({
      ...options,
      range: pianoRange,
      tempoRange: TEMPO_RANGE,
      handlers: { onChange, onNote: pressKey, onPlay: togglePlay, onTempoDrag: (change) => setTempo(settings.tempo + change) },
    }),
    onFrame() {
      audio?.clock.takeDue().forEach(showStep);
      showKeys();
    },
    onLayout: () => renderSong(),
    isPlaying: () => isPlaying(),
    onTogglePlay: () => togglePlay(),
  });

  const keyboards = [
    Studio.createKeyboard(element('flat-keyboard'), { ...PIANO_RANGE, onPress: pressKey }),
    Studio.createKeyboard(element('scale-keyboard'), { ...SCALE_RANGE, onPress: pressKey }),
  ];
  const keyPickers = all('.key-picker').map((container) => Studio.createKeyPicker(container, setKey));
  const lab = Studio.createLab(
    { bars: element('bars'), roll: element('chord-roll'), melody: element('melody-grid'), check: element('check') },
    { onChord: setChord, onNote: editMelody },
  );

  /* ---------- Song ---------- */

  function createSettings(mode, progression) {
    const degrees = [...progression.degrees];
    return {
      root: mode === 'major' ? 0 : 9, mode, degrees, voicing: 'near', tempo: 92,
      tracks: { chords: true, bass: true, melody: true, drums: true },
      melody: melodyRules.suggest(arrangement.chordsOf(harmony.createKey(0, mode), degrees)),
      isOwnMelody: false,
    };
  }

  /** Alles, was sich aus den Einstellungen ergibt. */
  function composeSong({ root, mode, degrees, voicing, tracks, melody, tempo }) {
    const key = harmony.createKey(root, mode);
    const chords = arrangement.chordsOf(key, degrees);
    const roll = arrangement.createRoll({ key, degrees, voicing, melody });
    return { key, chords, roll, melody, tempo, audible: roll.filter(({ track }) => tracks[track]) };
  }

  function readSaved() {
    const saved = storage.read(STORAGE_KEY);
    return saved.degrees?.length === 4 && saved.melody?.length === LENGTH && saved.tracks ? saved : null;
  }

  const save = () => storage.write(STORAGE_KEY, settings);

  function change(changes) {
    settings = { ...settings, ...changes };
    song = composeSong(settings);
    audio?.clock.setTempo(settings.tempo);
    audio?.synth.setTempo(settings.tempo);
    save();
    renderSong();
  }

  /** Neue Akkorde bekommen eine passende Melodie, außer du hast selbst eine gesetzt. */
  function changeChords(degrees, mode = settings.mode, root = settings.root) {
    const chords = arrangement.chordsOf(harmony.createKey(root, mode), degrees);
    const melody = settings.isOwnMelody ? settings.melody : melodyRules.suggest(chords);
    change({ degrees, mode, root, melody });
  }

  function setKey({ root, mode }) {
    if (mode === settings.mode) change({ root });
    else changeChords([...progressions[mode][0].degrees], mode, root);
  }

  function setChord(bar, degree) {
    changeChords(settings.degrees.map((current, index) => (index === bar ? degree : current)));
  }

  function editMelody(eighth, row) {
    const isRemoved = settings.melody[eighth] === row;
    const melody = settings.melody.map((current, index) => (index === eighth ? (isRemoved ? null : row) : current));
    change({ melody, isOwnMelody: true });
    if (!isRemoved && !isPlaying()) sound('melody', [melodyRules.noteOf(song.key, row)], 0.4);
  }

  function setTempo(value) {
    change({ tempo: Math.min(TEMPO_RANGE.max, Math.max(TEMPO_RANGE.min, value)) });
  }

  /* ---------- Klang ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht alles beim ersten Druck. */
  function ensureAudio() {
    if (!audio) {
      const context = new AudioContext();
      const synth = Studio.createSynth(context);
      synth.setMastered(true);
      synth.setTempo(settings.tempo);
      audio = { context, synth, clock: Studio.createClock(context, settings.tempo, planStep) };
    }
    audio.context.resume();
    return audio;
  }

  /** Der Taktgeber zählt Sechzehntel, Töne beginnen nur auf Achteln. */
  function planStep({ position, time, duration }) {
    const eighth = (position / 2) % LENGTH;
    if (!Number.isInteger(eighth)) return { eighth: Math.floor(eighth) };
    song.audible.filter(({ start }) => start === eighth).forEach(({ track, note, length }) => {
      const { voice, velocity } = VOICES[track];
      audio.synth.play(voice, { time, duration: length * 2 * duration, notes: [note], velocity });
    });
    if (settings.tracks.drums) arrangement.drumsAt(eighth).forEach(({ voice, velocity }) => audio.synth.play(voice, { time, velocity }));
    return { eighth };
  }

  const isPlaying = () => Boolean(audio?.clock.isPlaying());

  function play() {
    stopDemo();
    ensureAudio().clock.start();
    renderPlaying();
  }

  function stop() {
    if (!isPlaying()) return;
    audio.clock.stop();
    audio.synth.release();
    lab.setEighth(null);
    shownBar = null;
    renderPlaying();
  }

  function togglePlay() {
    if (isPlaying()) stop(); else play();
  }

  function sound(track, notes, seconds) {
    const { synth, context } = ensureAudio();
    const { voice, velocity } = VOICES[track];
    notes.forEach((note) => synth.play(voice, { time: context.currentTime + 0.01, duration: seconds, notes: [note], velocity }));
  }

  /* ---------- Tasten von Hand ---------- */

  /** Ein Ton der Tonart trägt seinen Akkord, ein leiterfremder klingt allein. */
  function pressKey(note) {
    const degree = harmony.degreeOf(song.key, note);
    if (degree < 0) {
      strike([note], 'melody', `${harmony.noteName(song.key, note)} gehört nicht zu ${song.key.name}.`);
      return;
    }
    const chord = song.key.chords[degree];
    let notes = harmony.inRootPosition(chord, note);
    if (notes.at(-1) >= NOTE_LIMIT) notes = notes.map((tone) => tone - 12);
    strike(notes, chord.quality, `${chord.fullName}: ${chord.tones.map(({ name }) => name).join(', ')}. Stufe ${chord.numeral} in ${song.key.name}.`);
  }

  function strike(notes, color, text) {
    clearTimeout(hand.timer);
    hand = { notes, color, timer: setTimeout(() => { hand = { notes: [] }; view.wake(); }, HAND_HOLD_MS) };
    sound('chords', notes, HAND_HOLD_MS / 1000);
    say(text);
    view.wake();
  }

  /* ---------- Hörbeispiele ---------- */

  function playDemo(name) {
    const isSame = activeDemo.name === name;
    stop();
    stopDemo();
    if (isSame) return;
    const { synth, context } = ensureAudio();
    const [topic, side] = name.split('-');
    const notes = demos[topic][side]({ key: song.key, degrees: settings.degrees });
    const eighth = 30 / DEMO_TEMPO;
    const begin = context.currentTime + 0.08;
    notes.forEach(({ voice, start, length, ...note }) => (
      synth.play(voice, { ...note, time: begin + start * eighth, duration: length * eighth })));
    const end = Math.max(...notes.map(({ start, length }) => start + length)) * eighth;
    activeDemo = { name, timer: setTimeout(() => { activeDemo = { name: null, timer: null }; renderDemos(); }, end * 1000 + 200) };
    renderDemos();
  }

  function stopDemo() {
    if (!activeDemo.name) return;
    clearTimeout(activeDemo.timer);
    audio.synth.release();
    activeDemo = { name: null, timer: null };
    renderDemos();
  }

  const renderDemos = () => all('[data-demo]').forEach((button) => (
    button.setAttribute('aria-pressed', String(button.dataset.demo === activeDemo.name))));

  /* ---------- Anzeige ---------- */

  const currentProgression = () => progressions[settings.mode]
    .find(({ degrees }) => degrees.every((degree, bar) => degree === settings.degrees[bar]));

  function renderSong() {
    const { key, chords } = song;
    const progression = currentProgression();
    view.device?.setSong({ ...song, roll: song.audible });
    keyboards.forEach((keyboard) => keyboard.setLabels(describeKey));
    keyPickers.forEach((picker) => picker.setKey(settings));
    lab.render({ ...song, roll: song.audible });
    all('.key-name').forEach((node) => { node.textContent = key.name; });
    element('scale-notes').textContent = key.degrees.map(({ name }) => name).join('  ');
    element('fl-key').textContent = key.flName;
    element('song-title').textContent = `${progression?.name ?? 'Eigene Folge'} in ${key.name}`;
    element('song-about').textContent = progression?.about ?? 'Beginnt oder endet deine Folge auf der ersten Stufe, fühlt sich die Schleife rund an.';
    element('song-numerals').textContent = chords.map(({ numeral }) => numeral).join(' – ');
    element('travel').textContent = Studio.describeTravel(chords, settings.voicing);
    element('tempo').value = settings.tempo;
    element('tempo-value').textContent = `${Math.round(settings.tempo)} BPM`;
    all('[name=voicing]').forEach((input) => { input.checked = input.value === settings.voicing; });
    all('[data-track]').forEach((input) => { input.checked = settings.tracks[input.dataset.track]; });
    renderProgressions(progression);
    renderDegrees();
    renderPlaying();
  }

  function describeKey(note) {
    const { key } = song;
    const degree = harmony.degreeOf(key, note);
    const name = harmony.noteName(key, note);
    if (degree < 0) return { text: '', label: `${name}, nicht in ${key.name}`, isInKey: false };
    return { text: name, label: `${name}, Stufe ${key.chords[degree].numeral}`, isRoot: degree === 0 };
  }

  function renderProgressions(active) {
    const container = element('progressions');
    if (container.dataset.mode !== settings.mode) {
      container.dataset.mode = settings.mode;
      container.replaceChildren(...progressions[settings.mode].map(({ id, name, degrees }) => {
        const button = document.createElement('button');
        Object.assign(button, { type: 'button', className: 'chip', textContent: name });
        button.dataset.progression = id;
        button.addEventListener('click', () => changeChords([...degrees]));
        return button;
      }));
    }
    [...container.children].forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.progression === active?.id)));
  }

  function renderDegrees() {
    all('[data-degree]').forEach((button) => {
      const { numeral, symbol, fullName, tones, quality } = song.key.chords[button.dataset.degree];
      button.dataset.quality = quality;
      button.querySelector('.numeral').textContent = numeral;
      button.querySelector('.symbol').textContent = symbol;
      button.querySelector('.full-name').textContent = fullName;
      button.querySelector('.tones').textContent = tones.map(({ name }) => name).join(' ');
    });
  }

  function renderPlaying() {
    view.device?.setPlaying(isPlaying());
    all('.play').forEach((button) => {
      button.textContent = isPlaying() ? 'Stopp' : 'Abspielen';
      button.setAttribute('aria-pressed', String(isPlaying()));
    });
    // Beim Abspielen wechselt der Text jeden Takt, das soll kein Vorleseprogramm unterbrechen.
    element('now').setAttribute('aria-live', isPlaying() ? 'off' : 'polite');
    view.wake();
  }

  const say = (text) => { element('now').textContent = text; };

  function showStep({ eighth }) {
    lab.setEighth(eighth);
    const bar = melodyRules.barOf(eighth);
    if (bar === shownBar) return;
    shownBar = bar;
    const { numeral, fullName } = song.chords[bar];
    say(`Takt ${bar + 1}: ${fullName}, Stufe ${numeral}`);
  }

  /** Drückt die Tasten der Töne, die gerade unter der Leiste liegen, dazu die von Hand angeschlagenen. */
  function showKeys() {
    const held = new Map(hand.notes.map((note) => [note, hand.color]));
    if (isPlaying()) {
      const eighth = (audio.clock.currentPosition() / 2) % LENGTH;
      view.device?.setPosition(eighth);
      song.audible
        .filter(({ track, start, length }) => track !== 'bass' && start <= eighth && eighth < start + length)
        .forEach(({ note, quality }) => held.set(note, quality ?? 'melody'));
    }
    view.device?.hold(held);
    keyboards.forEach((keyboard) => keyboard.hold(held));
  }

  /* ---------- Eingaben ---------- */

  Studio.setupCourse({ folder: 'Akkorde-Melodien', checksKey: 'flakkorde-v1' });

  all('.play').forEach((button) => button.addEventListener('click', togglePlay));
  all('[data-demo]').forEach((button) => button.addEventListener('click', () => playDemo(button.dataset.demo)));
  all('[data-degree]').forEach((button) => button.addEventListener('click', () => (
    pressKey(harmony.inRootPosition(song.key.chords[button.dataset.degree], SCALE_RANGE.lowest)[0]))));
  all('[name=voicing]').forEach((input) => input.addEventListener('change', () => change({ voicing: input.value })));
  all('[data-track]').forEach((input) => input.addEventListener('change', () => (
    change({ tracks: { ...settings.tracks, [input.dataset.track]: input.checked } }))));
  element('tempo').addEventListener('input', (event) => setTempo(Number(event.target.value)));
  element('suggest').addEventListener('click', () => change({ melody: melodyRules.suggest(song.chords), isOwnMelody: false }));
  element('clear').addEventListener('click', () => change({ melody: melodyRules.empty(), isOwnMelody: true }));

  view.start();
  Studio.app = { get song() { return song; }, get settings() { return settings; }, get device() { return view.device; }, get audio() { return audio; }, isPlaying, pressKey };
})();
