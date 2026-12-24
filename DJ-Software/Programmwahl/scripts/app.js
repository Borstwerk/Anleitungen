/* Verbindet Fragen, Bühne, Urteile und Tabelle. */
(() => {
  'use strict';

  const { Studio } = window;
  const { questions, djPrograms, storage } = Studio;
  const element = (id) => document.getElementById(id);

  const STORAGE_KEY = 'dj-programmwahl-v1'; // { answers, sound }
  const COURSE_KEY = 'dj-programm-v1'; // die Wahl für den ganzen Kurs, siehe shared/scripts/programs.js
  const NUMBERS = ['Keins', 'Eins', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Alle sechs'];
  const passes = (count) => `${NUMBERS[count]} ${count === 1 ? 'passt' : 'passen'}`;

  const saved = storage.read(STORAGE_KEY);
  const answers = Studio.cleanAnswers(saved.answers);
  let hasSound = saved.sound ?? true;
  let results = judgeAll();
  let step = 0;
  const ownProgram = djPrograms.find(({ name }) => name === storage.read(COURSE_KEY).name);
  let chosen = (ownProgram ?? djPrograms.find(({ name }) => results.get(name).verdict === 'yes') ?? djPrograms[0]).name;

  const sound = Studio.createCastingSound();
  const view = Studio.createStageView({
    createDevice: (options) => Studio.createCastingDevice({
      ...options,
      handlers: { onProgram: choose, onFall: (delay) => { if (hasSound) sound.fall(delay); }, onRise: (delay) => { if (hasSound) sound.rise(delay); } },
    }),
    onFrame() {},
    onLayout: () => showStage(),
    isPlaying: () => false,
    onTogglePlay: () => openStep((step + 1) % questions.length),
  });
  const flatCasting = Studio.createFlatCasting(element('flat-view'), choose);

  /* ---------- Urteile ---------- */

  function judgeAll() {
    return new Map(djPrograms.map(({ name }) => {
      const result = Studio.judgeProgram(name, answers);
      const signs = { yes: Studio.priceText(result.edition.price, answers.budget === 'once'), maybe: 'unsicher', no: 'fällt durch' };
      return [name, { ...result, sign: signs[result.verdict] }];
    }));
  }

  function summary() {
    const namesOf = (verdict) => djPrograms.filter(({ name }) => results.get(name).verdict === verdict).map(({ label }) => label);
    const [fits, unsure] = [namesOf('yes'), namesOf('maybe')];
    const rest = unsure.length ? ` Unsicher: ${unsure.join(', ')}.` : '';
    return fits.length ? `${passes(fits.length)}.${rest}` : `Keins passt${unsure.length ? ' sicher' : ''}.${rest} ${advice()}`;
  }

  function advice() {
    const change = Studio.suggestChange(answers);
    if (!change) return 'Ändere zwei Antworten.';
    const { number, label, isDropped, fits } = change;
    return `Frage ${number} ${isDropped ? 'ohne' : 'mit'} „${label}“: ${passes(fits)}.`;
  }

  /* ---------- Fragen ---------- */

  function answer({ id, isMultiple }, value) {
    if (isMultiple) answers[id] = answers[id].includes(value) ? answers[id].filter((entry) => entry !== value) : [...answers[id], value];
    else answers[id] = value;
    storage.write(STORAGE_KEY, { answers });
    if (hasSound) sound.wake();
    results = judgeAll();
    show();
  }

  const steps = Studio.createChips(element('steps'), questions.map((_, index) => ({ label: String(index + 1), index })), ({ index }) => openStep(index));
  steps.forEach(({ chip, index }) => chip.setAttribute('aria-label', `Frage ${index + 1}: ${questions[index].title}`));
  let choices = [];

  function openStep(index) {
    step = index;
    const question = questions[step];
    element('question').textContent = question.title;
    element('question-hint').textContent = question.hint;
    element('answers').setAttribute('aria-label', question.title);
    element('answers').replaceChildren();
    choices = Studio.createChips(element('answers'), question.answers, ({ value }) => answer(question, value));
    element('next').textContent = step === questions.length - 1 ? 'Von vorn' : 'Nächste Frage';
    showAnswers();
  }

  function showAnswers() {
    const { id } = questions[step];
    choices.forEach(({ chip, value }) => chip.setAttribute('aria-pressed', String([answers[id]].flat().includes(value))));
    steps.forEach(({ chip, index }) => {
      if (index === step) chip.setAttribute('aria-current', 'step'); else chip.removeAttribute('aria-current');
    });
  }

  /* ---------- Anzeige ---------- */

  function choose(name) {
    chosen = name;
    show();
  }

  function showStage() {
    flatCasting.show({ results, chosen });
    view.device?.show({ results, chosen });
    view.wake();
  }

  function showChosen() {
    const { label } = djPrograms.find(({ name }) => name === chosen);
    const result = results.get(chosen);
    element('chosen-title').textContent = label;
    element('chosen-edition').textContent = Studio.titleOf(result, answers.budget === 'once');
    element('chosen-why').replaceChildren(...Studio.createRemarks(result).children);
    const isOwn = storage.read(COURSE_KEY).name === chosen;
    element('take').disabled = isOwn;
    element('take').textContent = isOwn ? 'Im Kurs eingestellt' : 'Damit lernen';
  }

  function show() {
    showAnswers();
    element('now').textContent = summary();
    showChosen();
    Studio.showResults(element('results'), results, answers.budget === 'once');
    showStage();
  }

  /* ---------- Schalter ---------- */

  element('next').addEventListener('click', () => openStep((step + 1) % questions.length));
  element('take').addEventListener('click', () => {
    storage.write(COURSE_KEY, { name: chosen });
    showChosen();
  });
  element('sound').checked = hasSound;
  element('sound').addEventListener('change', ({ target }) => {
    hasSound = target.checked;
    storage.write(STORAGE_KEY, { sound: hasSound });
  });
  document.querySelectorAll('[data-checked]').forEach((place) => { place.textContent = Studio.offersChecked; });

  Studio.fillOfferTable(element('offers'));
  openStep(0);
  show();
  Studio.showPath();
  view.start();
})();
