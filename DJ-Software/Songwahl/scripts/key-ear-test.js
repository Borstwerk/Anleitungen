/* Hörtest: Zwei Songs laufen zusammen, ohne dass man ihre Tonarten sieht. Passen sie oder reiben sie sich? */
(() => {
  'use strict';

  const { crateSongs: songs, keyClock, createChips } = window.Studio;

  const TEMPO = 120;
  const ANSWERS = [{ name: 'match', label: 'Passt' }, { name: 'clash', label: 'Reibt sich' }];

  /** Nur Paare, bei denen der Unterschied deutlich ist. Wie sie ausgesucht wurden, steht im README. */
  const PAIRS = {
    match: [
      ['kellertreppe', 'blitzeis'], ['strandkorb', 'gummistiefel'], ['zebra', 'morgenlicht'], ['hinterhof', 'sonntag'],
      ['kaugummi', 'nachtbus'], ['nachtbus', 'morgenlicht'], ['kaugummi', 'zebra'], ['sonntag', 'kaugummi'],
    ],
    clash: [
      ['rolltreppe', 'kellertreppe'], ['discokugel', 'kellertreppe'], ['blitzeis', 'discokugel'], ['blitzeis', 'rolltreppe'],
      ['strandkorb', 'discokugel'], ['morgenlicht', 'kellertreppe'], ['zebra', 'kellertreppe'], ['gummistiefel', 'rolltreppe'],
    ],
  };
  const songOf = (name) => songs.find((song) => song.name === name);
  const REASONS = {
    partner: 'gleiche Zahl, also dieselben Töne', neighbour: 'Nachbarn auf der Uhr', clash: 'auf der Uhr zu weit auseinander',
  };
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  /**
   * @param {{ start, sides: NodeList, answers, result }} elements
   * @param {{ play(wanted): void }} sound nimmt der Bühne den Ton weg und spielt
   */
  function createKeyEarTest(elements, sound) {
    let pair = null;
    let hasAnswered = false;
    let score = { right: 0, total: 0 };
    const chips = createChips(elements.answers, ANSWERS, ({ name }) => answer(name));

    const isTogether = () => [...elements.sides].find((input) => input.checked).value === 'both';

    function play() {
      sound.play({ a: { song: pair.a, tempo: TEMPO }, b: isTogether() ? { song: pair.b, tempo: TEMPO } : null });
    }

    function startRound() {
      const kind = pick(ANSWERS).name;
      const [a, b] = pick(PAIRS[kind].map((names) => names.map(songOf)).filter(([first]) => first !== pair?.a));
      pair = { a, b, answer: kind, relation: keyClock.relate(a.code, b.code) };
      hasAnswered = false;
      elements.sides.forEach((input) => { input.checked = input.value === 'both'; });
      elements.result.textContent = 'Hör erst beide zusammen. Schalte dann zwischen einem und beiden um.';
      play();
      show();
    }

    function answer(name) {
      hasAnswered = true;
      const isRight = name === pair.answer;
      score = { right: score.right + (isRight ? 1 : 0), total: score.total + 1 };
      const { a, b, relation } = pair;
      elements.result.textContent = `${isRight ? 'Richtig' : 'Leider nicht'}. „${a.title}“ (${a.code}) und „${b.title}“ (${b.code}): ${REASONS[relation]}. Bisher ${score.right} von ${score.total}.`;
      show(name);
    }

    function show(picked = null) {
      elements.start.textContent = pair ? 'Nächstes Paar' : 'Hörtest starten';
      elements.sides.forEach((input) => { input.disabled = !pair; });
      chips.forEach(({ chip, name }) => {
        chip.disabled = !pair || hasAnswered;
        chip.setAttribute('aria-pressed', String(name === picked));
        chip.classList.toggle('is-right', hasAnswered && name === pair?.answer);
      });
    }

    /** Ein anderer Teil der Seite möchte spielen. */
    function stop() {
      if (!pair) return;
      pair = null;
      hasAnswered = false;
      elements.result.textContent = '';
      show();
    }

    elements.start.addEventListener('click', startRound);
    elements.sides.forEach((input) => input.addEventListener('change', play));
    show();
    return { stop };
  }

  window.Studio.createKeyEarTest = createKeyEarTest;
})();
