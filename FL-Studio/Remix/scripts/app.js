/* Verbindet Tresor, Regler, Aufträge, Tonart-Suche und Hörvergleiche. Es spielt immer nur eine Sache. */
(() => {
  'use strict';

  const { Studio } = window;
  const { remixRules: rules, band } = Studio;
  const { chordSets, inspect, keyOf, minorName, NATURAL_STRETCH, LIMITS } = rules;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = 'flremix-v1';
  const FINDER_OCTAVE = 60;
  const TONE_LENGTH = 0.5;
  const MODE_NOTES = {
    stretch: 'Riemen ab: Das Tempo ändert sich, die Tonhöhe bleibt.',
    resample: 'Riemen dran: Schneller heißt auch höher, wie bei einem Plattenspieler.',
  };

  const store = Studio.createRemixStore(STORAGE_KEY);
  let remix = store.load();
  let vocal = null; // berechnete Aufnahme
  /** Was läuft: 'remix', 'solo', ein Hörvergleich wie 'chops:cut', oder null. */
  let playing = null;
  let waitingFor = null; // gedrückt, aber noch nicht fertig berechnet
  let player = null;
  let context = null;
  let loop = null; // spielt die Hörvergleiche
  let toneSynth = null;
  let justSolved = false;

  const flat = Studio.createFlatSafe(element('flat-ring'));
  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createSafe({
      ...options,
      handlers: {
        onChange,
        onPlay: () => toggle('remix'),
        onTempo: (tempo) => change({ tempo }),
        onPitch: setPitch,
        onBelt: () => change({ mode: remix.mode === 'stretch' ? 'resample' : 'stretch' }),
        onChords: () => change({ chords: nextName(chordSets, remix.chords) }),
        onBeat: () => change({ beat: nextName(band.beats, remix.beat) }),
      },
    }),
    onFrame: follow,
    onLayout: showOnDevice,
    isPlaying: () => Boolean(playing),
    onTogglePlay: () => (playing ? stop() : toggle('remix')),
  });
  const chordChips = Studio.createChips(element('chords'), chordSets, ({ name }) => change({ chords: name }));
  const beatChips = Studio.createChips(element('beats'), band.beats, ({ name }) => change({ beat: name }));
  const jobs = Studio.createJobs(element('jobs'), { solved: store.loadSolved(), onStart: startJob, onSolve: store.saveSolved });

  /* ---------- Remix ---------- */

  function nextName(entries, name) {
    return entries[(entries.findIndex((entry) => entry.name === name) + 1) % entries.length].name;
  }

  function change(changes) {
    remix = { ...remix, ...changes };
    justSolved = jobs.check(remix);
    store.save(remix);
    player?.apply();
    render();
  }

  /** Wer an der Tonhöhe dreht, verlässt Resample. So macht es FL Studio auch. */
  function setPitch(pitch) {
    const value = Math.min(LIMITS.pitch.max, Math.max(LIMITS.pitch.min, pitch));
    if (value !== remix.pitch || remix.mode === 'resample') change({ pitch: value, mode: 'stretch' });
  }

  function startJob(start) {
    change(start);
    element('stage').scrollIntoView({ block: 'start' });
    element('play').focus({ preventScroll: true });
  }

  /* ---------- Wiedergabe ---------- */

  /** Der Gesang allein klingt immer so, wie er aufgenommen wurde. */
  const scene = () => (playing === 'solo' ? { ...remix, tempo: rules.SOURCE.tempo, mode: 'stretch', pitch: 0, isSolo: true } : remix);

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht der Kontext beim ersten Druck. */
  function wakeAudio() {
    context ??= new AudioContext({ sampleRate: Studio.singer.RATE });
    context.resume();
  }

  const nextFrame = () => new Promise((resolve) => { setTimeout(resolve, 30); });

  function silence() {
    player?.stop();
    loop?.stop();
  }

  function play(kind) {
    wakeAudio();
    silence();
    playing = null;
    waitingFor = kind;
    render();
    if (!vocal) return; // prepare() macht hier weiter
    if (kind === 'remix' || kind === 'solo') begin(kind);
    else playExample(kind);
  }

  function begin(kind) {
    waitingFor = null;
    playing = kind;
    player ??= Studio.createRemixPlayer(context, vocal, scene);
    player.play();
    render();
  }

  async function playExample(name) {
    await nextFrame(); // Erst „Moment …“ zeigen, dann rechnen.
    const samples = await Studio.renderExample(vocal, name);
    if (waitingFor !== name) return; // inzwischen kann etwas anderes gewählt sein
    waitingFor = null;
    playing = name;
    loop ??= Studio.createLoopPlayer(context);
    loop.play(Studio.toAudioBuffer(context, [samples], Studio.singer.RATE));
    render();
  }

  function stop() {
    waitingFor = null;
    playing = null;
    silence();
    render();
  }

  const toggle = (kind) => ([playing, waitingFor].includes(kind) ? stop() : play(kind));

  function playTone(note) {
    wakeAudio();
    toneSynth ??= Studio.createSynth(context);
    toneSynth.play('piano', { time: context.currentTime + 0.01, notes: [FINDER_OCTAVE + note], duration: TONE_LENGTH, trim: 2 });
  }

  /* ---------- Anzeige ---------- */

  const signed = (value, digits = 0) => `${value > 0 ? '+' : ''}${value.toLocaleString('de-DE', { maximumFractionDigits: digits }).replace('-', '−')}`;

  function describe(lock) {
    const chordKey = keyOf(lock.set);
    if (lock.isDetuned) return `Verstimmt, ${Math.abs(lock.cents)} Hundertstel neben dem Ton.`;
    if (!lock.isOpen) {
      const count = lock.blocked === 1 ? 'Ein Ton reibt' : `${lock.blocked} von ${lock.bolts.length} Tönen reiben`;
      return `${count}. Gesang in ${minorName(rules.SOURCE.root + lock.nearest)}, Akkorde in ${chordKey}.`;
    }
    if (justSolved) return 'Geknackt! Der Auftrag ist erledigt.';
    if (remix.mode === 'stretch' && Math.abs(lock.stretch) > NATURAL_STRETCH) {
      return `Offen. ${Math.round(Math.abs(lock.stretch))} Prozent Strecken hört man der Stimme aber an.`;
    }
    return `Offen. Alle Töne passen zu ${chordKey}.`;
  }

  function showOnDevice() {
    if (!view.device) return;
    view.device.setRemix(remix, inspect(remix));
    view.device.setPlaying(playing === 'remix');
  }

  function buttonText({ sound, idle }) {
    if (sound === waitingFor) return 'Moment …';
    return sound === playing ? 'Stopp' : idle;
  }

  /** Bringt alles auf den Stand von Remix und Wiedergabe. */
  function render() {
    const lock = inspect(remix);
    const semitones = remix.mode === 'resample' ? lock.shift : remix.pitch;
    element('verdict').textContent = describe(lock);
    element('mode-note').textContent = MODE_NOTES[remix.mode];
    element('tempo').value = remix.tempo;
    element('tempo-value').textContent = `${remix.tempo} BPM`;
    element('pitch').value = semitones;
    element('pitch-value').textContent = `${signed(semitones, 1)} Halbtöne`;
    all('[name=mode]').forEach((input) => { input.checked = input.value === remix.mode; });
    chordChips.forEach(({ name, chip }) => chip.setAttribute('aria-pressed', String(name === remix.chords)));
    beatChips.forEach(({ name, chip }) => chip.setAttribute('aria-pressed', String(name === remix.beat)));
    soundButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.sound === playing));
      button.textContent = buttonText(button.dataset);
    });
    flat.show(lock);
    showOnDevice();
    view.wake();
  }

  /** Läuft bei jedem Bild, solange etwas spielt. */
  function follow() {
    if (playing !== 'remix' || !player) return;
    player.takeDue().forEach((step) => view.device?.showStep(step));
    view.device?.setMouth(Studio.mouthAt(player.currentPlace()));
  }

  /* ---------- Start ---------- */

  async function prepare() {
    vocal = await Studio.renderVocal();
    if (waitingFor) play(waitingFor);
  }

  element('play').dataset.sound = 'remix';
  element('solo').dataset.sound = 'solo';
  chordChips.forEach(({ chip, symbols }) => { chip.title = symbols; });
  const soundButtons = all('[data-sound]');
  soundButtons.forEach((button) => {
    button.dataset.idle = button.textContent;
    button.addEventListener('click', () => toggle(button.dataset.sound));
  });
  element('tempo').addEventListener('input', ({ target }) => change({ tempo: Number(target.value) }));
  element('pitch').addEventListener('input', ({ target }) => setPitch(Number(target.value)));
  all('[name=mode]').forEach((input) => input.addEventListener('change', () => change({ mode: input.value })));
  Studio.createKeyFinder({ startNotes: store.loadNotes(), onTone: playTone, onChange: store.saveNotes });
  Studio.setupCourse({ folder: 'Remix', checksKey: STORAGE_KEY });

  render();
  view.start();
  prepare();
  Studio.app = {
    get remix() { return remix; }, get playing() { return playing; }, get device() { return view.device; }, get player() { return player; }, get vocal() { return vocal; },
    change, play, stop, follow,
  };
})();
