/* Verbindet Party, Klang, Tonart-Uhr, Rundgang, Hörtest und Abendplan. */
(() => {
  'use strict';

  const { Studio } = window;
  const { keyClock } = Studio;
  const element = (id) => document.getElementById(id);

  const LISTEN_TIME = 1400; // Millisekunden, die ein Paar zu hören sein muss, bevor es zählt
  const REFUSAL_TIME = 1500;
  const ACTIONS = {
    arrange: 'Alle aufstellen', down: 'Einen Halbton tiefer', up: 'Einen Halbton höher', clear: 'Mitte räumen', undo: 'Letzten zurückschicken', chain: 'Polonaise',
  };
  const RELATIONS = {
    same: 'dieselbe Tonart', partner: 'gleiche Zahl, das passt', neighbour: 'Nachbarn, das passt',
    near: 'fast Nachbarn, hör genau hin', clash: 'zu weit auseinander, es reibt sich',
  };

  const player = Studio.createPairPlayer();
  let owner = null; // wer gerade spielt: 'party', 'ear', 'evening' oder null
  let pairStart = Infinity; // seit wann das Paar zusammen zu hören ist
  let shownStep = null;

  const party = Studio.createParty(() => listen());
  const { state } = party;

  const view = Studio.createStageView({
    createDevice: (options) => Studio.createRingDevice({ ...options, handlers: { onGuest: party.choose } }),
    onFrame: follow,
    onLayout: () => refresh(),
    isPlaying: () => owner !== null || isRefusing(),
    onTogglePlay: toggleSound,
  });
  const tour = Studio.createTour({ steps: Studio.tourSteps, freePlay: Studio.freePlay, storageKey: 'dj-songwahl-v1', onChange: startGoal });
  const panel = Studio.createTourPanel({
    steps: element('steps'), title: element('step-title'), text: element('step-text'), goal: element('goal'),
    controls: element('step-controls'), next: element('next'), skip: element('skip'),
  }, tour, { nextLabel: 'Weiter', onStep: tour.go, onNext: () => refresh(), buildControls });
  const guestList = Studio.createGuestList(element('songs'), party.choose);
  const flatRing = Studio.createFlatRing(element('flat-view'), party.choose);

  /* ---------- Klang ---------- */

  /** Nur ein Teil der Seite spielt auf einmal. */
  function take(name) {
    if (owner === name) return;
    owner = name;
    pairStart = Infinity;
    if (name !== 'ear') earTest.stop();
    if (name !== 'evening') evening.stop();
  }

  /** Spielt, was auf der Tanzfläche steht. Läuft nach jeder Änderung der Party. */
  async function listen() {
    pairStart = Infinity;
    const wanted = party.playing();
    if (wanted.a) take('party');
    else if (owner !== 'party') { refresh(); return; }
    else owner = null;
    refresh();
    const isCurrent = await player.play(wanted);
    if (isCurrent && wanted.b && owner === 'party') pairStart = performance.now();
    refresh();
  }

  function silence() {
    take(null);
    player.stop();
    refresh();
  }

  function toggleSound() {
    if (owner) silence();
    else if (state.a || state.chain.length) listen();
    else party.choose('nachtbus');
  }

  const soundFor = (name) => ({
    async play(wanted) {
      take(name);
      refresh();
      await player.play(wanted);
      refresh();
    },
    stop: silence,
    beat: () => player.beatOf('a'),
  });
  const earTest = Studio.createKeyEarTest({
    start: element('ear-start'), sides: document.getElementsByName('side'), answers: element('ear-answers'), result: element('ear-result'),
  }, soundFor('ear'));
  const evening = Studio.createEvening({
    slots: element('slots'), play: element('evening-play'), suggest: element('evening-suggest'), result: element('evening-result'),
  }, soundFor('evening'));

  /* ---------- Rundgang ---------- */

  const press = {
    arrange: party.arrange,
    down: () => party.shiftBy(-1),
    up: () => party.shiftBy(1),
    clear: party.clear,
    undo: party.undoChain,
    chain: () => party.setChaining(!state.isChaining),
  };
  const isUseless = {
    arrange: () => state.isArranged,
    down: () => !state.b || state.shift <= -2,
    up: () => !state.b || state.shift >= 2,
    clear: () => !state.a && !state.chain.length,
    undo: () => !state.chain.length,
    chain: () => false,
  };

  function startGoal() {
    if (tour.step === shownStep) { refresh(); return; }
    shownStep = tour.step;
    party.setUp(shownStep.setup);
  }

  /** @returns {() => void} */
  function buildControls(step, container) {
    const buttons = step.actions.map((name) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = name === 'arrange' ? 'button' : 'chip';
      button.textContent = ACTIONS[name];
      button.addEventListener('click', press[name]);
      container.append(button);
      return { name, button };
    });
    return () => buttons.forEach(({ name, button }) => {
      button.setAttribute('aria-disabled', String(isUseless[name]()));
      if (name === 'arrange') button.hidden = isUseless.arrange();
      if (name === 'chain') button.setAttribute('aria-pressed', String(state.isChaining));
    });
  }

  /* ---------- Anzeige ---------- */

  const isRefusing = () => Boolean(state.refused) && performance.now() - state.refused.at < REFUSAL_TIME;
  const signed = (count) => `${count > 0 ? '+' : '−'}${Math.abs(count)}`;
  const inSemitones = (count) => `${signed(count)} ${Math.abs(count) === 1 ? 'Halbton' : 'Halbtöne'}`;

  function describeTempo({ a, b, tempo }) {
    if (state.isEqualTempo) return '';
    if (!tempo.isFitting) return ` Das Tempo passt nicht: ${a.tempo} zu ${b.tempo}.`;
    const counted = { 0.5: ', doppelt gezählt', 1: '', 2: ', halb gezählt' }[tempo.factor];
    return ` Tempo ${Math.round(Math.abs(tempo.change) * 100)} % verstellt${counted}.`;
  }

  function describePair(pair) {
    const { a, b, key, isKeyFitting } = pair;
    if (!state.isArranged) return `„${a.title}“ und „${b.title}“ ${isKeyFitting ? 'mögen sich' : 'reiben sich'}.`;
    const shift = state.shift ? ` (${inSemitones(state.shift)})` : '';
    return `${a.code} und ${party.codeOf(b.name)}${shift}: ${RELATIONS[key]}.${describeTempo(pair)}`;
  }

  function describeChain() {
    if (state.refused) return state.refused.reason;
    if (!state.chain.length) return 'Wer führt die Polonaise an? Am besten jemand Langsames.';
    const count = `${state.chain.length} von ${party.CHAIN_LENGTH} laufen mit.`;
    return party.isStuck() ? `${count} Hier passt niemand mehr dahinter. Schick den Letzten zurück.` : count;
  }

  function describe() {
    if (state.isChaining) return describeChain();
    const pair = party.pair();
    if (pair) return describePair(pair);
    if (!state.a) return 'Die Mitte ist leer. Tippe einen Song an.';
    const { title, code, tempo } = party.songOf(state.a);
    const details = [state.isArranged && `${code}, ${keyClock.nameOf(code)}`, !state.isEqualTempo && `${tempo} BPM`].filter(Boolean).join(', ');
    return `„${title}“ tanzt allein${details ? `: ${details}` : ''}.`;
  }

  /** Laune eines Gastes, siehe `createDanceFloor`. */
  function moodFor({ pair, friends, beat, isSounding }) {
    const idle = { mood: 'wait', beat, isCheering: false, energy: 0 };
    return (name) => {
      if (isRefusing() && state.refused.name === name) return { ...idle, mood: 'mud', beat: performance.now() / 400 };
      if (!isSounding) return idle;
      if (state.chain.includes(name)) return { mood: 'dance', beat, isCheering: state.chain.length === party.CHAIN_LENGTH, energy: 0.6 };
      if (name === state.a || name === state.b) {
        if (!pair) return { ...idle, mood: 'dance', energy: 0.7 };
        if (pair.key === 'clash') return { ...idle, mood: 'mud' };
        if (!pair.tempo.isFitting) return { ...idle, mood: 'stumble', energy: 0.5 };
        return { mood: 'dance', beat, isCheering: pair.isKeyFitting, energy: pair.isKeyFitting ? 1 : 0.2 };
      }
      return friends.has(party.songOf(name).code) ? { ...idle, mood: 'dance', energy: 0.05 } : idle;
    };
  }

  function signOf(pair) {
    if (!pair || !player.isSounding('b')) return null;
    if (pair.key === 'clash' || !pair.tempo.isFitting) return 'clash';
    return pair.isKeyFitting ? 'match' : null;
  }

  function show() {
    const pair = party.pair();
    const isSounding = owner === 'party' && player.isSounding();
    const beat = isSounding ? player.beatOf('a') : 0;
    const { a, b, chain, isArranged } = state;
    const lead = chain.at(-1) ?? a;
    const friends = new Set(state.hasLights && isArranged && lead ? keyClock.friendsOf(party.songOf(lead).code) : []);
    const taken = isArranged ? [a, b, ...chain].filter(Boolean).map(party.codeOf) : [];
    const next = {
      a, b, chain, isArranged, hasTempo: !state.isEqualTempo, friends, taken, beat,
      sign: signOf(pair), target: tour.target, moodOf: moodFor({ pair, friends, beat, isSounding }),
    };
    panel.show(next);
    guestList.show(next);
    flatRing.show(next);
    const text = describe();
    if (element('now').textContent !== text) element('now').textContent = text;
    element('sound').textContent = owner === 'party' ? 'Stopp' : 'Anhören';
    view.device?.show(next);
  }

  /** Läuft bei jedem Bild, solange sich etwas bewegt. */
  function follow() {
    if (evening.isPlaying) evening.follow();
    const isHeard = performance.now() - pairStart > LISTEN_TIME;
    tour.check({ party, pair: isHeard ? party.pair() : null });
    show();
  }

  function refresh() {
    follow();
    view.wake();
  }

  element('sound').addEventListener('click', toggleSound);
  Studio.createNameTable({ list: element('names'), programs: element('programs'), remark: element('remark') }, Studio.keyNames, Studio.keyRemarks);
  Studio.setupCourse({ folder: 'Songwahl' });
  startGoal();
  view.start();
})();
