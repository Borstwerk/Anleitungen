/* Verbindet Bausatz, Klang und Werkbank mit Bauanleitung und Tausch-Labor. */
(() => {
  'use strict';

  const { Studio } = window;
  const { kits, kitRules, kitMix } = Studio;
  const element = (id) => document.getElementById(id);
  const all = (selector) => [...document.querySelectorAll(selector)];

  const FIRST_KIT = 'house';
  const SHOWCASE_STEP = 5; // Beim Laden ist das Modell halb fertig, damit man die Idee sofort sieht.

  const progress = Studio.createKitProgress();
  let kitName = progress.lastKit() ?? FIRST_KIT;
  /** So weit ist das Modell gebaut. Die Seite der Anleitung folgt, sobald jemand ein Teil wählt. */
  let step = SHOWCASE_STEP;
  let page = progress.nextStep(kitName);
  /** Was läuft: 'model' (bis zum aktuellen Teil), 'only' (nur dieses Teil), 'swap' (das Labor) oder null. */
  let playing = null;
  let audio = null;

  const manual = Studio.createManual(element('pages'), { onListen: listen, onDone: setDone });
  const listOptions = { titleOf: manual.titleOf, onSelect: selectStep };
  const partList = Studio.createPartList(element('part-list'), listOptions);
  const tray = Studio.createPartList(element('tray'), listOptions);
  const swapLab = Studio.createSwapLab(element('swap'), { onChange: () => refreshMix('swap') });

  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => {
      const device = Studio.createWorkbench({
        ...options, handlers: { onChange, onPlay: togglePlay, onKit: selectKit, onStep: selectStep, onStepBy: stepBy },
      });
      device.setStep(kitName, step);
      return device;
    },
    onFrame: follow,
    onLayout() { view.device?.setPlaying(playing === 'model'); },
    isPlaying: () => playing !== null,
    onTogglePlay: togglePlay,
  });

  const kit = () => kits[kitName];

  /* ---------- Bauen ---------- */

  function selectKit(name) {
    if (name === kitName) return;
    kitName = name;
    page = progress.nextStep(name);
    step = SHOWCASE_STEP;
    progress.setLastKit(name);
    refreshMix('model', 'only');
    render();
    say(`${kit().name}: ${kit().model} mit ${kit().steps.length} Teilen`);
  }

  function selectStep(index) {
    step = index;
    page = index;
    refreshMix('model', 'only');
    render();
    say(`Teil ${step + 1}, ${kit().steps[step].piece}: ${manual.titleOf(kitName, step)}`);
  }

  function stepBy(delta) {
    const next = Math.min(Math.max(step + delta, 0), kit().steps.length - 1);
    if (next !== step) selectStep(next);
    else say(delta > 0 ? `${kit().model} fertig. Kein Teil übrig.` : 'Weiter zurück geht es nicht.');
  }

  /** Blättern in der Anleitung. Die Werkbank baut mit. */
  function turnPage(delta) {
    selectStep(Math.min(Math.max(page + delta, 0), kit().steps.length - 1));
    manual.focus(kitName, page);
    const top = element('pages').getBoundingClientRect().top;
    if (top < 0) element('pages').scrollIntoView();
  }

  function setDone(index, value) {
    progress.setDone(kitName, index, value);
    render();
  }

  /* ---------- Spielen ---------- */

  function mixFor(kind) {
    if (kind === 'swap') return kitMix.createMix(swapLab.sources);
    if (kind === 'only') return kitMix.createMix(kitMix.allFrom(kitName), kit().steps[step].adds ?? []);
    return kitMix.mixUntil(kitName, step);
  }

  const isAudible = ({ drums, tones }) => drums.length + tones.length > 0;

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht alles beim ersten Druck. */
  function ensureAudio(tempo) {
    if (!audio) {
      const context = new AudioContext();
      const player = Studio.createKitPlayer(context);
      audio = { context, player, clock: Studio.createClock(context, tempo, player.planStep) };
    }
    audio.context.resume();
    return audio;
  }

  function play(kind) {
    stop();
    const mix = mixFor(kind);
    if (!isAudible(mix)) {
      say('Noch macht kein Teil Musik. Setz das nächste ein.');
      return;
    }
    const { player, clock } = ensureAudio(mix.tempo);
    player.setMix(mix);
    clock.setTempo(mix.tempo);
    clock.start();
    playing = kind;
    renderPlaying();
  }

  function stop() {
    if (!playing) return;
    audio.clock.stop();
    audio.player.release();
    playing = null;
    view.device?.setBeat(0);
    renderPlaying();
  }

  const toggle = (kind) => (playing === kind ? stop() : play(kind));
  function togglePlay() { toggle('model'); }

  /** Hörknopf einer Anleitungsseite. Zuerst rückt die Werkbank auf denselben Stand. */
  function listen(part) {
    if (step !== page) {
      step = page;
      refreshMix('model', 'only');
      render();
    }
    toggle(part === 'until' ? 'model' : 'only');
  }

  /** Neue Teile spielen sofort mit, ohne dass der Takt von vorn beginnt. */
  function refreshMix(...kinds) {
    if (kinds.includes('swap')) renderSwap();
    if (!kinds.includes(playing)) return;
    const mix = mixFor(playing);
    if (!isAudible(mix)) {
      stop();
      return;
    }
    audio.player.setMix(mix);
    audio.clock.setTempo(mix.tempo);
  }

  /* ---------- Das Modell folgt dem Ton ---------- */

  function follow() {
    if (!playing) return;
    const due = audio.clock.takeDue();
    if (!view.device || playing === 'swap') return;
    due.forEach(({ hits }) => { if (hits.length) view.device.hit(hits); });
    view.device.setBeat(audio.clock.currentPosition() / 4);
  }

  /* ---------- Anzeige ---------- */

  function say(text) {
    if (element('now').textContent !== text) element('now').textContent = text;
  }

  function render() {
    const { tempo, key, swing, steps } = kit();
    const isDone = (index) => progress.isDone(kitName, index);
    all('[data-kit-choice]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.kitChoice === kitName)));
    element('kit-facts').textContent = `${tempo} BPM, ${key}, ${swing ? `${swing} % Swing` : 'kein Swing'}`;
    partList.render(kitName, { builtUntil: step, current: page, isDone });
    tray.render(kitName, { builtUntil: step, current: step, isDone });
    const count = progress.countDone(kitName);
    element('done-count').textContent = count === steps.length ? `Fertig, dein ${kit().name}-Track steht.` : `${count} von ${steps.length} Schritten erledigt`;
    all('[data-page-by]').forEach((button) => { button.disabled = !steps[page + Number(button.dataset.pageBy)]; });
    view.device?.setStep(kitName, step);
    renderPlaying();
  }

  function renderPlaying() {
    view.device?.setPlaying(playing === 'model');
    all('.play').forEach((button) => showPressed(button, playing === 'model'));
    showPressed(element('swap-play'), playing === 'swap');
    const part = step === page ? { model: 'until', only: 'only' }[playing] : null;
    manual.render(kitName, page, { isDone: (index) => progress.isDone(kitName, index), playing: part });
    view.wake();
  }

  function showPressed(button, isPressed) {
    button.textContent = isPressed ? 'Stopp' : 'Abspielen';
    button.setAttribute('aria-pressed', String(isPressed));
  }

  function renderSwap() {
    element('swap-name').textContent = swapLab.describe();
  }

  function buildKitChoices() {
    all('.kit-choice').forEach((container) => container.append(...Object.entries(kits).map(([name, { name: label }]) => {
      const chip = document.createElement('button');
      Object.assign(chip, { type: 'button', className: 'chip', textContent: label });
      chip.dataset.kitChoice = name;
      chip.addEventListener('click', () => selectKit(name));
      return chip;
    })));
  }

  Studio.setupCourse({ folder: 'Genre-Projekte', checksKey: 'flgenre-v1' });
  buildKitChoices();
  render();
  renderSwap();
  say(`${kit().name}: ${kit().model} mit ${kit().steps.length} Teilen`);

  all('.play').forEach((button) => button.addEventListener('click', togglePlay));
  all('[data-step-by]').forEach((button) => button.addEventListener('click', () => stepBy(Number(button.dataset.stepBy))));
  all('[data-page-by]').forEach((button) => button.addEventListener('click', () => turnPage(Number(button.dataset.pageBy))));
  element('swap-play').addEventListener('click', () => toggle('swap'));
  element('swap-dice').addEventListener('click', swapLab.roll);

  view.start();
  Studio.app = {
    get kitName() { return kitName; }, get step() { return step; }, get page() { return page; }, get playing() { return playing; },
    get device() { return view.device; }, get audio() { return audio; }, selectKit, selectStep, play, stop,
  };
})();
