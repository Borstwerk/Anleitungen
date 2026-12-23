/* Verbindet Tastatur, Tänzer, Nachschlagen, Üben und Liste. */
(() => {
  'use strict';

  const { Studio } = window;
  const { notation, shortcutTable, practiceSets } = Studio;
  const element = (id) => document.getElementById(id);

  const STORAGE_KEY = 'flkeys-v1';
  const NEXT_TASK_AFTER = 1700; // Millisekunden, damit die Antwort lesbar bleibt
  const RESERVED = {
    macOS: 'Cmd+N, Cmd+T, Cmd+W und alles mit Cmd+Q behält der Browser für sich, Cmd+Option+Q beendet ihn sogar. Diese Kürzel klickst du besser an.',
    Windows: 'Strg+N, Strg+T und Strg+W behält der Browser für sich. Diese Kürzel klickst du besser an.',
  };

  const store = Studio.createSheetStore(STORAGE_KEY);
  const saved = store.load();
  const taps = Studio.createTaps();
  let { hasSymbols, hasSound } = saved;
  let system = 'macOS';
  let lookup = null;
  let mode = 'lookup'; // oder 'practice'
  let combo = null; // zuletzt ausgelöste Kombination
  let held = [];
  let verdict = null; // 'good', 'bad', 'shown' oder null
  let nextTimer = null;

  const input = Studio.createKeyInput({ onHold: hold, onFire: fire });
  const flat = Studio.createFlatKeyboard(element('flat-keyboard'), input.press);
  const list = Studio.createKeyList(
    { search: element('search'), chips: element('areas'), count: element('count'), groups: element('groups') },
    { areas: saved.areas, onAreas: store.saveAreas },
  );
  const practice = Studio.createPractice(saved.known, { onKnown: store.saveKnown });
  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createDanceFloor({ ...options, handlers: { onChange, onKey: input.press, onHat: surprise } }),
    onFrame: () => {},
    onLayout: render,
    isPlaying: () => false,
    onTogglePlay: () => input.press('space'),
  });

  /* ---------- Tasten ---------- */

  function hold(next) {
    if (nextTimer) nextTask();
    if (hasSound && next.length > held.length) taps.play(next.length - held.length, { first: held.length });
    held = next;
    combo = null;
    verdict = null;
    render();
  }

  function fire(next) {
    if (nextTimer) nextTask();
    const isAnswer = mode === 'practice';
    if (isAnswer) verdict = practice.answer(next, system) ? 'good' : 'bad';
    dance(next, verdict);
    if (isAnswer && verdict === 'good') nextTimer = setTimeout(nextTask, NEXT_TASK_AFTER);
  }

  /** Der Tänzer führt eine Kombination vor. */
  function dance(next, tone = null) {
    const standing = held.filter((key) => next.modifiers.includes(key)).length;
    if (hasSound) taps.play(next.modifiers.length + 1 - standing, { first: standing, finish: tone === 'shown' ? null : tone });
    held = [];
    combo = next;
    view.device?.react(tone);
    render({ isTap: true });
  }

  /** Klick auf die Melone: beim Nachschlagen ein Kürzel nach Zufall, beim Üben die Lösung. */
  function surprise() {
    if (mode === 'practice') {
      reveal();
      return;
    }
    const candidates = shortcutTable.shortcuts.filter(({ mouse }) => !mouse);
    input.clear();
    dance(notation.combosOf(candidates[Math.floor(Math.random() * candidates.length)], system)[0]);
  }

  /* ---------- Üben ---------- */

  function nextTask() {
    clearTimeout(nextTimer);
    nextTimer = null;
    practice.next();
    clearKeys();
    render();
  }

  function clearKeys() {
    input.clear();
    held = [];
    combo = null;
    verdict = null;
  }

  function reveal() {
    if (nextTimer) return;
    practice.giveUp();
    verdict = 'shown';
    input.clear();
    dance(notation.combosOf(practice.task, system)[0], verdict);
  }

  function setMode(next) {
    clearTimeout(nextTimer);
    nextTimer = null;
    mode = next;
    clearKeys();
    render();
  }

  /* ---------- Anzeige ---------- */

  const meaningHtml = ({ area, text }) => `<li><b>${area.label}</b> ${text}</li>`;
  const comboHtml = (value) => notation.comboHtml(value, system, hasSymbols);

  function lookupText() {
    if (combo) {
      const meanings = lookup.meanings(combo);
      return { title: comboHtml(combo), detail: meanings.length ? `<ul>${meanings.map(meaningHtml).join('')}</ul>` : '<p>Dieses Kürzel steht nicht auf dem Spickzettel.</p>' };
    }
    if (held.length) return { title: `${comboHtml({ modifiers: held })}<i>+</i>…`, detail: '<p>Hell sind jetzt die Tasten, die dazu passen.</p>' };
    return { title: 'Drück eine Taste.', detail: '<p>Hell sind die Tasten, die allein schon etwas tun, und die Umschalttasten.</p>' };
  }

  function practiceText() {
    const { task } = practice;
    const title = `<small>${task.area.label}</small> ${task.text}`;
    const wrongMeaning = () => {
      const meanings = lookup.meanings(combo);
      const meaning = meanings.find(({ area }) => area === task.area) ?? meanings[0];
      return meaning ? `${comboHtml(combo)} ist „${meaning.text}“ (${meaning.area.label}).` : `${comboHtml(combo)} ist es nicht.`;
    };
    const detail = {
      good: () => `Richtig: ${comboHtml(combo)}`,
      bad: () => `${wrongMeaning()} Versuch es noch mal.`,
      shown: () => `So geht es: ${notation.shortcutHtml(task, system, hasSymbols)}. Jetzt du.`,
    }[verdict]?.() ?? (held.length ? `${comboHtml({ modifiers: held })}<i>+</i>…` : 'Welche Tasten sind das?');
    return { title, detail: `<p>${detail}</p>` };
  }

  function render({ isTap = false } = {}) {
    if (!lookup) return;
    const isPractice = mode === 'practice';
    const steps = combo ? [...combo.modifiers, combo.key] : held;
    // Beim Üben verrät das Licht nichts, dann sind alle Tasten gleich hell.
    const useful = isPractice ? new Set(Studio.keyLayouts.layouts[system].map(({ id }) => id)) : lookup.usefulKeys(combo ? combo.modifiers : held);
    const tone = ['good', 'bad'].includes(verdict) ? verdict : '';
    flat.show({ steps, useful, tone });
    view.device?.setPose({ steps, useful, tone, isTap });

    const { title, detail } = isPractice ? practiceText() : lookupText();
    element('now').innerHTML = title;
    element('meaning').innerHTML = detail;
    element('practice').hidden = !isPractice;
    element('lookup-help').hidden = isPractice;
    const { known, total } = practice.score();
    element('score').textContent = `Du kannst ${known} von ${total}.`;
    view.device?.setProgress(isPractice ? known / total : 0);
    element('reserved').hidden = !element('real-keyboard').checked;
    element('reserved').textContent = RESERVED[system];
    view.wake();
  }

  function renderList() {
    element('symbols').hidden = system !== 'macOS';
    element('symbols').setAttribute('aria-pressed', hasSymbols);
    element('swap-system').textContent = system === 'macOS' ? 'Windows-Tasten zeigen' : 'Mac-Tasten zeigen';
    element('search').placeholder = system === 'macOS' ? 'Marker, quantize, Cmd+B' : 'Marker, quantize, Strg+B';
    element('system-name').textContent = system;
    list.show({ system, hasSymbols });
  }

  function setSystem(next) {
    system = next;
    lookup = Studio.createLookup(system);
    clearKeys();
    flat.setSystem(system);
    view.device?.setSystem(system);
    render();
    renderList();
  }

  /* ---------- Bedienung ---------- */

  practiceSets.forEach(({ id, label }) => element('set').add(new Option(label, id)));
  practice.choose(saved.set);
  element('set').value = practice.setId;
  element('sound').checked = hasSound;

  document.querySelectorAll('[name=mode]').forEach((radio) => radio.addEventListener('change', () => setMode(radio.value)));
  element('set').addEventListener('change', ({ target }) => {
    practice.choose(target.value);
    store.saveSet(target.value);
    setMode('practice');
  });
  element('reveal').addEventListener('click', reveal);
  element('skip').addEventListener('click', nextTask);
  element('reset-known').addEventListener('click', () => { practice.reset(); render(); });
  element('surprise').addEventListener('click', surprise);
  element('real-keyboard').addEventListener('change', () => render());
  element('sound').addEventListener('change', ({ target }) => {
    hasSound = target.checked;
    store.saveSound(hasSound);
  });
  element('symbols').addEventListener('click', () => {
    hasSymbols = !hasSymbols;
    store.saveSymbols(hasSymbols);
    render();
    renderList();
  });
  element('swap-system').addEventListener('click', () => document.querySelector('[name=system]:not(:checked)').click());
  element('print').addEventListener('click', () => window.print());

  Studio.connectRealKeyboard({
    isOn: () => element('real-keyboard').checked, getSystem: () => system, input, onFire: fire,
  });
  Studio.setupLookupPage({ onSystem: setSystem });
  view.start().then(() => {
    view.device?.setSystem(system);
    render();
  });

  Studio.app = {
    press: input.press, setMode, reveal, next: nextTask,
    get state() { return { mode, system, held, combo, verdict, task: practice.task }; },
    partScreenPosition: (id) => view.device?.partScreenPosition(id),
  };
})();
