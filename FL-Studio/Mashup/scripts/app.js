/* Verbindet Trapez, Schalter, Kurven, Rechner und Übung. Es spielt immer nur eine Sache. */
(() => {
  'use strict';

  const { Studio } = window;
  const { TIMES, acts, findAct, overlapOf } = Studio.actRules;
  const { STEPS_PER_BAR } = Studio.songGrid;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = 'flmashup-v1';
  const CHORD = { octave: 48, length: 1.6, minor: [0, 3, 7], major: [0, 4, 7] };
  const BOUNDARY = TIMES.start + TIMES.length / 2;

  const store = Studio.createMashStore(STORAGE_KEY);
  const saved = store.load();
  let scene = saved.scene;
  let playing = null; // 'act', 'count' oder null
  let waitingFor = null; // gedrückt, aber die Stimmen sind noch nicht berechnet
  let startBar = 0;
  let voices = null;
  let context = null;
  let player = null;
  let chordSynth = null;

  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flat = Studio.createFlatTrapeze(element('flat-trapeze'), isCalm);
  const curves = Studio.createCurves(element('curves'), jumpTo);
  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createTrapezeAct({
      ...options,
      handlers: {
        onChange,
        onPlay: () => toggle('act'),
        onAct: () => change({ act: acts[(acts.indexOf(scene.act) + 1) % acts.length] }),
        onKey: () => change({ isClash: !scene.isClash }),
        onJump: jumpTo,
      },
    }),
    onFrame: follow,
    onLayout: showOnDevice,
    isPlaying: () => Boolean(playing),
    onTogglePlay: () => (playing || waitingFor ? stop() : toggle('act')),
  });
  const chips = [element('acts'), element('acts-again')].flatMap((container) => Studio.createChips(container, acts, (act) => change({ act: findAct(act.name) })));
  const pair = Studio.createPairCheck(saved.pair, { onChange: store.savePair });
  const game = Studio.createPhraseGame(
    { cells: element('beats'), result: element('hit'), help: element('show-count'), jump: element('jump') },
    { getStep: () => player.currentStep(), onEnd: stop },
  );
  const actPlan = Studio.createActPlan(() => scene);

  function change(changes) {
    scene = { ...scene, ...changes };
    store.saveScene(scene);
    render();
  }

  /* ---------- Wiedergabe ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht der Kontext beim ersten Druck. */
  function wakeAudio() {
    context ??= new AudioContext({ sampleRate: Studio.singer.RATE });
    context.resume();
  }

  function play(kind) {
    wakeAudio();
    player?.stop();
    playing = null;
    waitingFor = kind;
    if (voices) begin(kind); // sonst macht prepare() hier weiter
    render();
  }

  function begin(kind) {
    waitingFor = null;
    playing = kind;
    player ??= Studio.createDeckPlayer(context, voices);
    if (kind === 'count') {
      game.start();
      player.play(game.plan);
    } else player.play(actPlan, startBar * STEPS_PER_BAR);
    startBar = 0;
  }

  function stop() {
    waitingFor = null;
    playing = null;
    startBar = 0;
    player?.stop();
    render();
  }

  const toggle = (kind) => ([playing, waitingFor].includes(kind) ? stop() : play(kind));

  function jumpTo(bar) {
    startBar = bar;
    play('act');
  }

  /** Spielt die Grundakkorde der eingestellten Tonarten. @param {'a' | 'b' | 'both'} which */
  function playChords(which) {
    stop();
    wakeAudio();
    chordSynth ??= Studio.createSynth(context);
    chordSynth.release();
    const { keys } = pair;
    const notes = (which === 'both' ? ['a', 'b'] : [which])
      .flatMap((song) => CHORD[keys[song].isMinor ? 'minor' : 'major'].map((interval) => CHORD.octave + (song === 'a' ? 0 : 12) + keys[song].root + interval));
    ['piano', 'strings'].forEach((voice) => chordSynth.play(voice, { time: context.currentTime + 0.05, notes, duration: CHORD.length, trim: voice === 'piano' ? 1.3 : 1 }));
  }

  /* ---------- Anzeige ---------- */

  const format = (value) => value.toLocaleString('de-DE', { maximumFractionDigits: 1 });
  const barsText = (value) => (value < 0.05 ? 'gar nicht' : `${format(value)} ${format(value) === '1' ? 'Takt' : 'Takte'}`);

  /** Was die beiden Schalter bei dieser Nummer anrichten. */
  function describeTrouble() {
    const { act, isClash, isLate } = scene;
    const isTogether = overlapOf(act).songs > 0;
    const clash = isTogether
      ? 'B steht in f-Moll und reibt sich an A, solange beide klingen.'
      : 'B steht in f-Moll. Hier stört das kaum, denn beide klingen nie gleichzeitig.';
    const late = isTogether
      ? 'B liegt zwei Schläge daneben. Die Trapeze treffen sich nicht, und die Kugel fällt.'
      : 'B liegt zwei Schläge daneben und setzt mitten im Takt ein.';
    return [isClash ? clash : '', isLate ? late : ''].filter(Boolean).join(' ') || 'Tonart und Einsatz passen. Beide treffen sich auf jeder Eins.';
  }

  function describePlace(bar) {
    if (bar < TIMES.start) return 'Nur Song A.';
    if (bar < BOUNDARY) return 'Der Übergang läuft. Gleich kommt die Phrasengrenze.';
    return bar < TIMES.start + TIMES.length ? 'Phrasengrenze vorbei, B übernimmt.' : 'Nur noch Song B.';
  }

  /** Schreibt nur bei Änderungen, sonst läse ein Screenreader jedes Bild vor. */
  function write(id, text) {
    if (element(id).textContent !== text) element(id).textContent = text;
  }

  function showOnDevice() {
    if (!view.device) return;
    view.device.setTexts(scene.act.label, `Song B in ${scene.isClash ? 'f-Moll' : 'e-Moll'}`);
    view.device.setPlaying(playing === 'act');
  }

  function showAct() {
    const { act } = scene;
    const { songs, basses } = overlapOf(act);
    curves.showAct(act);
    element('act-name').textContent = act.label;
    element('act-story').textContent = act.story;
    element('act-when').textContent = act.when;
    element('act-overlap').textContent = `Beide Songs zusammen: ${barsText(songs)}. Beide Bässe zusammen: ${barsText(basses)}.`;
    element('act-steps').innerHTML = act.steps.map((step) => `<li>${step}</li>`).join('');
  }

  function buttonText({ sound, idle }) {
    if (sound === waitingFor) return 'Moment …';
    return sound === playing ? 'Stopp' : idle;
  }

  /** Bringt alles auf den Stand von Nummer, Schaltern und Wiedergabe. */
  function render() {
    chips.forEach(({ name, chip }) => chip.setAttribute('aria-pressed', String(name === scene.act.name)));
    element('clash').checked = scene.isClash;
    element('late').checked = scene.isLate;
    write('trouble', describeTrouble());
    showAct();
    if (playing !== 'act') {
      write('now', scene.act.story);
      curves.showBar(null);
      flat.show(Studio.REST_POSE, false);
    }
    soundButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.sound === playing));
      button.textContent = buttonText(button.dataset);
    });
    game.render(playing === 'count');
    showOnDevice();
    view.wake();
  }

  /** Läuft bei jedem Bild, solange etwas spielt. */
  function follow() {
    if (!playing || !player) return;
    const due = player.takeDue();
    if (playing === 'count') {
      game.follow();
      return;
    }
    if (due.some(({ step }) => step % 4 === 0)) view.device?.hitBeat();
    const pose = Studio.poseAt(scene, player.currentStep());
    write('now', describePlace(pose.bar));
    curves.showBar(pose.bar);
    flat.show(pose, true);
    view.device?.setPose(pose);
  }

  function fillTable() {
    element('act-table').append(...acts.map(({ name, label, when, controls }) => {
      const row = document.createElement('tr');
      row.innerHTML = `<th scope="row">${label}</th><td>${when}</td><td>${controls.map((control) => Studio.laneLabels[control]).join(', ')}</td><td><button type="button" class="chip">Anhören</button></td>`;
      row.querySelector('button').addEventListener('click', () => {
        change({ act: findAct(name) });
        element('stage').scrollIntoView({ block: 'start' });
        play('act');
      });
      return row;
    }));
  }

  /* ---------- Start ---------- */

  async function prepare() {
    voices = await Studio.renderVoices();
    if (waitingFor) play(waitingFor);
  }

  const soundButtons = all('[data-sound]');
  soundButtons.forEach((button) => {
    button.dataset.idle = button.textContent;
    button.addEventListener('click', () => toggle(button.dataset.sound));
  });
  element('clash').addEventListener('change', ({ target }) => change({ isClash: target.checked }));
  element('late').addEventListener('change', ({ target }) => change({ isLate: target.checked }));
  all('[data-chords]').forEach((button) => button.addEventListener('click', () => playChords(button.dataset.chords)));
  fillTable();
  Studio.setupCourse({ folder: 'Mashup', checksKey: STORAGE_KEY });

  render();
  view.start();
  prepare();
  Studio.app = {
    get scene() { return scene; }, get playing() { return playing; }, get device() { return view.device; }, get player() { return player; }, get voices() { return voices; }, get context() { return context; },
    change, play, stop, follow, jumpTo, game,
  };
})();
