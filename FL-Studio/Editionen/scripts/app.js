/* Verbindet Puppen, Lied, Ziele und Tabellen. */
(() => {
  'use strict';

  const { Studio } = window;
  const { editions, editionTables, editionPrices, choirSong, judgeGoals, rankOf } = Studio;
  const element = (id) => document.getElementById(id);

  const STORAGE_KEY = 'fleditionen-v1';
  const store = Studio.createEditionStore(STORAGE_KEY);

  let chosenGoals = store.loadGoals();
  let selected = judgeGoals(chosenGoals).needed;
  let isNested = false;
  let isPlaying = false;
  let isWaiting = false; // gedrückt, aber das Lied ist noch nicht berechnet
  let choir = null;
  let audio = null; // { context, player, buffers }

  const flat = Studio.createFlatDolls(element('flat-dolls'), pressDoll);
  const view = Studio.createStageView({
    createDevice: ({ onChange, ...options }) => Studio.createDollChoir({ ...options, handlers: { onChange, onDoll: pressDoll } }),
    onFrame: follow,
    onLayout: render,
    isPlaying: () => isPlaying,
    onTogglePlay: togglePlay,
  });

  /* ---------- Edition wählen ---------- */

  function select(id) {
    if (id === selected) return;
    selected = id;
    if (isPlaying) audio.player.play(audio.buffers[selected]);
    render();
  }

  function setNested(value) {
    isNested = value;
    render();
  }

  /** Der erste Klick wählt die Puppe, der nächste steckt die kleineren hinein oder holt sie heraus. */
  function pressDoll(id) {
    if (id === selected && rankOf(id) > 0) setNested(!isNested);
    else select(id);
  }

  /* ---------- Lied ---------- */

  /** Browser erlauben Ton erst nach einer Eingabe, deshalb entsteht der Kontext beim ersten Druck. */
  function ensureAudio() {
    if (!audio) {
      const context = new AudioContext({ sampleRate: choirSong.RATE });
      const buffers = Object.fromEntries(Object.entries(choir.mixes).map(([id, channels]) => [id, Studio.toAudioBuffer(context, channels, choirSong.RATE)]));
      audio = { context, buffers, player: Studio.createLoopPlayer(context) };
    }
    audio.context.resume();
  }

  function play() {
    isWaiting = !choir;
    if (choir) {
      ensureAudio();
      isPlaying = true;
      audio.player.play(audio.buffers[selected]);
    }
    render();
  }

  function stop() {
    isWaiting = false;
    isPlaying = false;
    audio?.player.stop();
    flat.sing(null);
    render();
  }

  function togglePlay() {
    if (isPlaying || isWaiting) stop(); else play();
  }

  /** Läuft bei jedem Bild, solange das Lied spielt. */
  function follow() {
    if (!isPlaying) return;
    const share = Math.max(0, audio.player.position() / choirSong.DURATION) % 1;
    const mouths = choir.mouthsAt(share);
    view.device?.setSong({ beat: share * choirSong.BEATS, mouths, isStuttering: choir.isStuttering(share) });
    flat.sing(Object.fromEntries(editions.slice(0, rankOf(selected) + 1).map(({ id }) => [id, mouths[id]])));
  }

  /* ---------- Anzeige ---------- */

  const listNames = (names) => names.join(', ').replace(/, ([^,]*)$/, ' und $1');

  function describeSong(index) {
    if (!index) return 'Fruity singt allein: Beat, Bass und Akkorde.';
    return `Neu mit ${editions[index].name}: ${editions[index].part}. ${listNames(editions.slice(0, index).map(({ name }) => name))} ${index > 1 ? 'singen' : 'singt'} weiter mit.`;
  }

  function render() {
    const index = rankOf(selected);
    const edition = editions[index];
    const scene = { count: index + 1, isNested: isNested && index > 0 };
    view.device?.setScene(scene);
    if (!isPlaying) view.device?.setSong(null);
    flat.show(scene);

    element('edition-name').textContent = edition.name;
    element('edition-text').textContent = edition.text;
    element('edition-price').innerHTML = `<b>${editionTables.priceText(selected)}</b>, einmalig, Stand ${editionPrices.date}`;
    element('edition-part').textContent = describeSong(index);
    element('editions').querySelectorAll('input').forEach((input) => { input.checked = input.value === selected; });
    element('play').textContent = isWaiting ? 'Moment …' : (isPlaying ? 'Stopp' : 'Singen lassen');
    element('nest').textContent = scene.isNested ? 'Auspacken' : 'Ineinanderstecken';
    element('nest').disabled = !index;
    view.wake();
  }

  function renderVerdict() {
    const { needed, deciding, next } = judgeGoals(chosenGoals);
    element('goals').querySelectorAll('input').forEach((box) => { box.checked = chosenGoals.includes(box.value); });
    element('verdict-name').textContent = editionTables.nameOf(needed);
    element('verdict-price').textContent = `${editionTables.priceText(needed)} am ${editionPrices.date}`;
    element('verdict-reason').innerHTML = describeReason(needed, deciding, next);
  }

  function describeReason(needed, deciding, next) {
    if (!chosenGoals.length) return '<p>Noch nichts angehakt. Auch die kleinste Edition baut ganze Songs.</p>';
    if (needed === 'F') return '<p>Alles, was du angehakt hast, steckt schon in der kleinsten.</p>';
    return `<p>Den Ausschlag ${deciding.length === 1 ? 'gibt' : 'geben'}:</p><ul>${deciding.map(({ title }) => `<li>${title}</li>`).join('')}</ul>
      <p>Ohne ${deciding.length === 1 ? 'diesen Punkt' : 'diese Punkte'} würde ${editionTables.nameOf(next)} genügen.</p>`;
  }

  /* ---------- Start ---------- */

  function fillPage() {
    element('editions').innerHTML = editions.map(({ id, name }) => `<label><input type="radio" name="edition" value="${id}"><span>${name}</span></label>`).join('');
    element('goals').innerHTML = editionTables.goalsHtml();
    element('additions').innerHTML = editionTables.additionsHtml();
    editionTables.fillNumbers(element('numbers'));
    editionTables.fillPrices(element('prices'));
    element('price-date').textContent = editionPrices.date;
    element('price-source').href = editionPrices.source;
  }

  async function prepare() {
    choir = await Studio.renderChoir();
    if (isWaiting) play();
  }

  fillPage();
  element('editions').addEventListener('change', ({ target }) => select(target.value));
  element('play').addEventListener('click', togglePlay);
  element('nest').addEventListener('click', () => setNested(!isNested));
  element('goals').addEventListener('change', () => {
    chosenGoals = [...element('goals').querySelectorAll('input:checked')].map(({ value }) => value);
    store.saveGoals(chosenGoals);
    renderVerdict();
    select(judgeGoals(chosenGoals).needed);
  });
  element('show-verdict').addEventListener('click', () => {
    select(judgeGoals(chosenGoals).needed);
    element('stage').scrollIntoView({ block: 'start' });
  });

  Studio.setupLookupPage({});
  renderVerdict();
  render();
  view.start();
  prepare();

  Studio.app = {
    select, setNested, play, stop, follow,
    get state() { return { selected, isNested, isPlaying, chosenGoals }; },
    get device() { return view.device; }, get choir() { return choir; }, get audio() { return audio; },
  };
})();
