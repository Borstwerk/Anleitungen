/* Verbindet Klang, Klangband und Maschine mit Labor, Rezepten und Hörbeispielen. */
(() => {
  'use strict';

  const { Studio } = window;
  const { recipes, phrases, demos, parameters, patchRules, storage } = Studio;
  const { PARAMETERS, CHOICES, toPosition, fromPosition } = parameters;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = 'fl-sounddesign-lab-v1';
  const TEMPO = 120;
  const DEMO_BEAT = 0.5; // Sekunden
  const OCTAVES = { min: 1, max: 6, shown: 2 };
  const SVG = 'http://www.w3.org/2000/svg';
  // Lage auf der deutschen Tastatur: A bis K weiß, W E T Z U schwarz.
  const COMPUTER_KEYS = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK'];
  const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let { recipeId, patch } = readSaved() ?? { recipeId: 'pluck', patch: recipes.pluck.patch };
  let demo = { name: null, patch: null, timer: null };
  let audio = null;
  let lastFrame = 0;
  let wasMoving = false;
  let keyboard = null;
  const heldKeys = new Map(); // gedrückte Computertaste → Ton

  const ribbon = Studio.createSoundRibbon(patch);
  const charts = all('.ribbon-chart').map((canvas) => Studio.createRibbonChart(canvas, ribbon));
  const editor = Studio.createPatchEditor(element('patch'), change);

  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createRollingMill({
      ...options,
      ribbon,
      handlers: { onChange, onPlay: togglePlay, onTurn: turnParameter, onWave: nextWave, onLfoTarget: nextLfoTarget },
    }),
    onFrame: moveRibbon,
    onLayout() {
      view.device?.setPatch(activePatch());
      view.device?.setPlaying(isPlaying());
      charts.forEach((chart) => chart.draw());
    },
    isPlaying: () => isActive() || ribbon.isMoving(),
    onTogglePlay: () => togglePlay(),
  });

  /* ---------- Klang einstellen ---------- */

  function readSaved() {
    const saved = storage.read(STORAGE_KEY);
    const isComplete = saved.patch?.oscillators?.length === 3 && Object.keys(Studio.initialPatch).every((name) => name in saved.patch);
    return isComplete ? saved : null;
  }

  const save = () => storage.write(STORAGE_KEY, { recipeId, patch });

  /** Was gerade zu hören und zu sehen ist: das Hörbeispiel, sonst der eigene Klang. */
  const activePatch = () => demo.patch ?? patch;

  function change(changes) {
    stopDemo();
    patch = { ...patch, ...changes };
    save();
    showPatch();
  }

  function loadRecipe(id) {
    stopDemo();
    const wasPlaying = isPlaying();
    stop();
    recipeId = id;
    patch = recipes[id].patch;
    save();
    showPatch();
    if (wasPlaying) play();
  }

  function turnParameter(name, share) {
    const definition = PARAMETERS[name];
    // Gestufte Regler brauchen die genaue Stellung, sonst gehen kleine Bewegungen beim Runden verloren.
    change({ [name]: fromPosition(definition, toPosition(definition, patch[name]) + share) });
    say(`${definition.knobLabel ?? definition.label}: ${definition.format(patch[name])}`);
  }

  function nextOf(options, current) {
    const names = Object.keys(options);
    return names[(names.indexOf(current) + 1) % names.length];
  }

  function nextWave(index) {
    const wave = nextOf(CHOICES.wave, patch.oscillators[index].wave);
    const { mix } = patch.oscillators[index];
    const isSilent = index > 0 && !mix;
    change({ oscillators: patch.oscillators.map((current, i) => (i === index ? { ...current, wave, mix: isSilent ? 30 : mix } : current)) });
    say(`Oszillator ${index + 1}: ${CHOICES.wave[wave]}${isSilent ? ', Mix Level 30 %' : ''}`);
  }

  function nextLfoTarget() {
    const lfoTarget = nextOf(CHOICES.lfoTarget, patch.lfoTarget);
    change({ lfoTarget, lfoDepth: patch.lfoDepth || 50 });
    say(`LFO-Ziel: ${CHOICES.lfoTarget[lfoTarget]}`);
  }

  /* ---------- Spielen ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht alles beim ersten Druck. */
  function ensureAudio() {
    if (!audio) {
      const context = new AudioContext();
      const engine = Studio.createVoiceEngine(context, activePatch());
      const clock = Studio.createClock(context, TEMPO, (step) => {
        Studio.planPhraseStep(engine, currentPhrase(), patch, step);
      });
      audio = { context, engine, clock };
    }
    audio.context.resume();
    return audio;
  }

  const currentPhrase = () => phrases[recipes[recipeId].phrase];
  const isPlaying = () => Boolean(audio?.clock.isPlaying());
  /** Klingt noch etwas? Dann läuft das Band weiter. */
  const isActive = () => isPlaying() || Boolean(audio?.engine.isSounding());

  function play() {
    stopDemo();
    ensureAudio().clock.start();
    renderPlaying();
  }

  function stop() {
    if (!isPlaying()) return;
    audio.clock.stop();
    audio.engine.stopAll();
    renderPlaying();
  }

  function togglePlay() {
    if (isPlaying()) stop(); else play();
  }

  function pressNote(note) {
    stop();
    stopDemo();
    ensureAudio().engine.noteOn(note);
    view.wake();
  }

  function releaseNote(note) {
    audio?.engine.noteOff(note);
  }

  /** Spielt Töne mit einem Klang, ohne den eigenen zu verändern. Derselbe Knopf hält an. */
  function playDemo(name, demoPatch, notes) {
    const isSame = demo.name === name;
    stop();
    stopDemo();
    if (isSame) return;
    const { engine, context } = ensureAudio();
    demo = { name, patch: demoPatch, timer: null };
    showPatch();
    const seconds = Studio.playOnce(engine, notes, demoPatch, context.currentTime + 0.08, DEMO_BEAT);
    demo.timer = setTimeout(stopDemo, (seconds + demoPatch.release * 2 + 0.3) * 1000);
  }

  function stopDemo() {
    if (!demo.name) return;
    clearTimeout(demo.timer);
    audio.engine.stopAll();
    demo = { name: null, patch: null, timer: null };
    showPatch();
  }

  /* ---------- Band und Tasten bewegen ---------- */

  /** Der zuletzt angeschlagene Ton gibt dem Band Höhe und Alter, der lauteste die Stärke. */
  function hearNow() {
    if (!audio) return null;
    const now = audio.context.currentTime - (audio.context.outputLatency ?? 0);
    const voices = audio.engine.articulations().filter(({ on }) => on <= now);
    const latest = voices.at(-1);
    if (!latest) return null;
    const pitch = latest.pitches.filter(({ time }) => time <= now).at(-1);
    const isHeld = ({ on, off }) => on <= now && now < off;
    return {
      note: pitch.note, time: now - latest.on, heldFor: latest.off - latest.on,
      notes: voices.filter(isHeld).map(({ pitches }) => pitches.filter(({ time }) => time <= now).at(-1).note),
    };
  }

  function moveRibbon(isVisible) {
    const now = performance.now();
    const dt = wasMoving ? Math.min((now - lastFrame) / 1000, 0.1) : 0.016;
    lastFrame = now;
    const voice = hearNow();
    const isRunning = isActive();
    // Bei reduzierter Bewegung bleibt das Bild eines einzelnen Tons stehen.
    ribbon.update(isCalm ? 1 : dt, voice, isCalm || !isRunning);
    keyboard.hold(new Map((isRunning ? voice?.notes ?? [] : []).map((note) => [note, 'melody'])));
    charts.forEach((chart, index) => { if (index || (isVisible && document.body.classList.contains('is-flat'))) chart.draw(); });
    wasMoving = isRunning || ribbon.isMoving();
  }

  /* ---------- Anzeige ---------- */

  function say(text) {
    if (element('now').textContent !== text) element('now').textContent = text;
  }

  function showPatch() {
    const shown = activePatch();
    audio?.engine.setPatch(shown);
    ribbon.setPatch(shown);
    view.device?.setPatch(shown);
    renderPatch();
    view.wake();
  }

  const isUnchanged = () => patch === recipes[recipeId].patch || JSON.stringify(patch) === JSON.stringify(recipes[recipeId].patch);

  function renderPatch() {
    const { name, about } = recipes[recipeId];
    const isOriginal = isUnchanged();
    editor.render(patch);
    renderKeyboard();
    all('[data-recipe]').forEach((button) => button.setAttribute('aria-pressed', String(isOriginal && button.dataset.recipe === recipeId)));
    all('[data-demo]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.demo === demo.name)));
    all('[data-parameter]').forEach((input) => {
      const definition = PARAMETERS[input.dataset.parameter];
      const value = patch[input.dataset.parameter];
      input.value = Math.round(toPosition(definition, value) * input.max);
      input.setAttribute('aria-valuetext', definition.format(value));
      input.nextElementSibling.textContent = definition.format(value);
    });
    element('sound-title').textContent = isOriginal ? name : `${name}, von dir verändert`;
    element('sound-about').textContent = about;
    element('reset-sound').hidden = isOriginal;
    say(isOriginal ? name : `${name}, verändert`);
  }

  function renderKeyboard() {
    const lowest = Studio.baseOf(patch);
    if (keyboard?.lowest === lowest) return;
    const container = element('lab-keyboard');
    container.replaceChildren();
    keyboard = Studio.createKeyboard(container, { lowest, octaves: OCTAVES.shown, onPress: pressNote, onRelease: releaseNote });
    keyboard.lowest = lowest;
    const names = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];
    keyboard.setLabels((note) => {
      const pitch = note % 12;
      const octave = Math.floor(note / 12) - 1;
      return { text: pitch ? '' : `C${octave}`, label: `${names[pitch]}, Oktave ${octave}` };
    });
    element('octave').textContent = `Oktave ${patch.octave}`;
    element('octave-down').disabled = patch.octave <= OCTAVES.min;
    element('octave-up').disabled = patch.octave >= OCTAVES.max;
  }

  function renderPlaying() {
    view.device?.setPlaying(isPlaying());
    all('.play').forEach((button) => {
      button.textContent = isPlaying() ? 'Stopp' : 'Abspielen';
      button.setAttribute('aria-pressed', String(isPlaying()));
    });
    view.wake();
  }

  function createChip(text, onClick) {
    const button = document.createElement('button');
    Object.assign(button, { type: 'button', className: 'chip', textContent: text });
    button.addEventListener('click', onClick);
    return button;
  }

  function buildRecipeChips() {
    all('.recipe-choice').forEach((container) => container.append(...Object.entries(recipes).map(([id, { name }]) => {
      const chip = createChip(name, () => loadRecipe(id));
      chip.dataset.recipe = id;
      return chip;
    })));
  }

  function drawPath(d, viewBox) {
    const svg = document.createElementNS(SVG, 'svg');
    const path = document.createElementNS(SVG, 'path');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', d);
    svg.append(path);
    return svg;
  }

  function buildRecipeList() {
    const template = element('recipe-template');
    element('recipe-list').append(...Object.entries(recipes).map(([id, { name, facts, patch: recipePatch, phrase }]) => {
      const item = template.content.cloneNode(true);
      item.querySelector('.recipe-shape').append(drawPath(Studio.ribbonPath(recipePatch, { width: 300, height: 100 }), '0 0 300 100'));
      item.querySelector('h3').textContent = name;
      item.querySelectorAll('[data-fact]').forEach((node) => { node.textContent = facts[node.dataset.fact]; });
      const listen = item.querySelector('.listen');
      listen.dataset.demo = `recipe-${id}`;
      listen.setAttribute('aria-label', `${name} anhören`);
      listen.addEventListener('click', () => playDemo(`recipe-${id}`, recipePatch, phrases[phrase]));
      const open = item.querySelector('.open');
      open.setAttribute('aria-label', `${name} ins Labor laden`);
      open.addEventListener('click', () => {
        loadRecipe(id);
        element('labor').scrollIntoView();
      });
      return item;
    }));
  }

  /** Fünf Wellenformen mit ihren Obertönen. Die Balken sind die Teiltöne 1 bis 12. */
  function buildWaveStrip() {
    const plain = { ...demos.wave.b.patch, octave: 3 };
    all('[data-wave]').forEach((button) => {
      const { wave } = button.dataset;
      const partials = patchRules.partialsOf(wave);
      const bars = wave === 'noise'
        ? Array.from({ length: 24 }, (_, index) => ({ x: index * 5 + 1.5, strength: 0.42 + 0.16 * Math.sin(index * 2.4) }))
        : Array.from({ length: 12 }, (_, index) => ({ x: index * 10 + 3, strength: Math.abs(partials.find(({ ratio }) => ratio === index + 1)?.amplitude ?? 0) }));
      const loudest = wave === 'noise' ? 1 : Math.max(...bars.map(({ strength }) => strength));
      const d = bars.filter(({ strength }) => strength > 0.004).map(({ x, strength }) => `M${x} 40V${(40 - (strength / loudest) * 36).toFixed(1)}`).join('');
      button.querySelector('.wave-curve').append(drawPath(Studio.wavePath(wave, 120, 56), '0 0 120 56'));
      button.querySelector('.wave-partials').append(drawPath(d, '0 0 120 41'));
      button.dataset.demo = `wave-${wave}`;
      const oscillators = [{ ...plain.oscillators[0], wave }, ...plain.oscillators.slice(1)];
      button.addEventListener('click', () => playDemo(`wave-${wave}`, { ...plain, oscillators }, [[0, 0, 2.5]]));
    });
  }

  /* ---------- Eingaben ---------- */

  function handleComputerKey(event) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || event.target.closest('select')) return;
    const index = COMPUTER_KEYS.indexOf(event.code);
    if (index < 0) return;
    const note = Studio.baseOf(patch) + index;
    heldKeys.set(event.code, note);
    pressNote(note);
  }

  function releaseComputerKey({ code }) {
    if (!heldKeys.has(code)) return;
    releaseNote(heldKeys.get(code));
    heldKeys.delete(code);
  }

  Studio.setupCourse({ folder: 'Sounddesign', checksKey: 'flsound-v1' });
  buildRecipeChips();
  buildRecipeList();
  buildWaveStrip();
  renderPatch();

  all('.play').forEach((button) => button.addEventListener('click', togglePlay));
  all('.compare [data-demo]').forEach((button) => button.addEventListener('click', () => {
    const [topic, side] = button.dataset.demo.split('-');
    const { patch: demoPatch, notes } = demos[topic][side];
    playDemo(button.dataset.demo, demoPatch, notes);
  }));
  all('[data-parameter]').forEach((input) => input.addEventListener('input', () => (
    change({ [input.dataset.parameter]: fromPosition(PARAMETERS[input.dataset.parameter], input.value / input.max) }))));
  element('reset-sound').addEventListener('click', () => loadRecipe(recipeId));
  element('octave-down').addEventListener('click', () => change({ octave: patch.octave - 1 }));
  element('octave-up').addEventListener('click', () => change({ octave: patch.octave + 1 }));
  document.addEventListener('keydown', handleComputerKey);
  document.addEventListener('keyup', releaseComputerKey);
  window.addEventListener('blur', () => [...heldKeys.keys()].forEach((code) => releaseComputerKey({ code })));

  view.start();
  Studio.app = { get patch() { return patch; }, get device() { return view.device; }, get audio() { return audio; }, ribbon, isPlaying, loadRecipe, change };
})();
