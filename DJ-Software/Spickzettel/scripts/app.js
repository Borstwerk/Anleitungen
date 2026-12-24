/* Verbindet Tafel, Suche, Wörterbuch und Tastenliste. */
(() => {
  'use strict';

  const { Studio } = window;
  const { terms, djPrograms, storage } = Studio;
  const element = (id) => document.getElementById(id);

  const STORAGE_KEY = 'dj-spickzettel-v1'; // { sound, system }
  const FIRST = 'Im Hintergrund weiterlaufen'; // Sechs Programme, drei verschiedene Namen
  const HITS = 6;
  const EXAMPLES = ['Flux', 'PFL', 'Quantize', 'Kill'];

  const saved = storage.read(STORAGE_KEY);
  let term = terms.find(({ title }) => title === FIRST);
  let own = 0;
  let system = saved.system ?? (/Mac|iPhone|iPad/.test(navigator.userAgent) ? 'mac' : 'windows');
  let hasSound = saved.sound ?? true;

  const sound = Studio.createFlapSound();
  const view = Studio.createStageView({
    createDevice: (options) => Studio.createBoardDevice({
      ...options, handlers: { onKey: press, onProgram: chooseProgram, onClack: (strength) => { if (hasSound) sound.clack(strength); } },
    }),
    onFrame() {},
    onLayout: () => show(),
    isPlaying: () => false,
    onTogglePlay: () => press('shuffle'),
  });
  const flatBoard = Studio.createFlatBoard(element('flat-view'), chooseProgram);
  const termList = Studio.createTermList({ groups: element('groups'), topics: element('topics'), compare: element('compare') }, (next) => {
    pick(next);
    element('stage').scrollIntoView();
  });
  const keyTable = Studio.createKeyTable({ body: element('keys'), note: element('keys-note') });
  const showOwnName = Studio.createOwnName(element('own-name'));

  /* ---------- Auswahl ---------- */

  function pick(next) {
    term = next;
    if (hasSound) sound.wake();
    show();
  }

  const steps = {
    back: () => terms.indexOf(term) - 1,
    next: () => terms.indexOf(term) + 1,
    shuffle: () => terms.indexOf(term) + 1 + Math.floor(Math.random() * (terms.length - 1)), // nie derselbe
  };

  function press(name) {
    pick(terms[(steps[name]() + terms.length) % terms.length]);
  }

  /** Klick auf eine Zeile der Tafel. Der Umschalter weiter unten merkt sich die Wahl für den ganzen Kurs. */
  function chooseProgram(name) {
    [...element('programs').children][djPrograms.findIndex((program) => program.name === name)].click();
  }

  /* ---------- Suche ---------- */

  function createHit({ term: found, word, program }) {
    const hit = document.createElement('button');
    Object.assign(hit, { type: 'button', className: 'hit' });
    const [name, meaning] = [document.createElement('b'), document.createElement('span')];
    name.textContent = word;
    const isOwnWord = word === found.title;
    meaning.textContent = [program && `in ${program.label}`, !isOwnWord && found.title, isOwnWord && found.topic.title].filter(Boolean).join(': ');
    hit.append(name, meaning);
    hit.addEventListener('click', () => pick(found));
    return hit;
  }

  function search() {
    const input = element('search').value;
    const hits = Studio.findTerms(input);
    element('hits').replaceChildren(...hits.slice(0, HITS).map(createHit));
    element('examples').hidden = Boolean(input.trim());
    const rest = hits.length - HITS;
    element('hit-note').textContent = !input.trim() ? '' : (hits.length ? (rest > 0 ? `und ${rest} weitere. Tipp noch einen Buchstaben.` : '') : 'Nichts gefunden. Probier ein anderes Wort, auf Deutsch oder Englisch.');
    return hits;
  }

  element('search').addEventListener('input', search);
  element('search-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const [first] = search();
    if (first) pick(first.term);
  });
  Studio.createChips(element('examples'), EXAMPLES.map((label) => ({ label })), ({ label }) => {
    element('search').value = label;
    pick(search()[0].term);
  });

  /* ---------- Anzeige ---------- */

  function show() {
    const next = { term, own };
    flatBoard.show(next);
    view.device?.show(next);
    const { topic, title, courseName, use, names } = term;
    element('term-title').textContent = title;
    element('term-use').textContent = use;
    showOwnName(djPrograms[own], names[own]);
    element('term-course').textContent = courseName === title ? `Mehr dazu in Station ${topic.number}` : `Station ${topic.number} nennt das „${courseName}“`;
    element('term-course').href = `../${topic.folder}/index.html`;
    view.wake();
  }

  function showKeys() {
    document.querySelectorAll('input[name=system]').forEach((input) => { input.checked = input.value === system; });
    keyTable.show(djPrograms[own], system);
  }

  /* ---------- Schalter ---------- */

  element('sound').checked = hasSound;
  element('sound').addEventListener('change', ({ target }) => {
    hasSound = target.checked;
    storage.write(STORAGE_KEY, { sound: hasSound });
  });
  document.querySelectorAll('input[name=system]').forEach((input) => input.addEventListener('change', () => {
    system = input.value;
    storage.write(STORAGE_KEY, { system });
    showKeys();
  }));
  Studio.createChips(element('walk'), [{ label: 'Zurück', name: 'back' }, { label: 'Zufall', name: 'shuffle' }, { label: 'Weiter', name: 'next' }], ({ name }) => press(name));
  element('print').addEventListener('click', () => window.print());

  Studio.createProgramSwitch(element('programs'), (program, index) => {
    own = index;
    document.querySelectorAll('[data-program]').forEach((place) => { place.textContent = program.label; });
    termList.show(index);
    showKeys();
    show();
  });
  Studio.showPath();
  view.start();
})();
