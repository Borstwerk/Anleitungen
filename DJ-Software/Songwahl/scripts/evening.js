/* „Ein Abend in sechs Songs“: Songs auf Plätze verteilen, die Kurve der Energie ansehen und alles anspielen. */
(() => {
  'use strict';

  const { crateSongs: songs, keyClock } = window.Studio;

  const BEATS = 8; // so lang ist jeder Song beim Anspielen
  /** Energie von 1 bis 5. Kein Messwert, sondern eine Einschätzung, wie du sie auch für deine Songs triffst. */
  const ENERGY = {
    sonntag: 1, hinterhof: 2, strandkorb: 2, gummistiefel: 3, kaugummi: 3, nachtbus: 3, zebra: 3,
    discokugel: 4, morgenlicht: 4, kellertreppe: 5, blitzeis: 5, rolltreppe: 5,
  };
  /** Was zu welcher Stunde passt. `low` und `high` sind Grenzen der Energie. */
  const SLOTS = [
    { label: 'Türen auf', low: 1, high: 2, tooMuch: 'zum Türenöffnen? Da ist noch niemand warm.' },
    { label: 'Warmwerden', low: 2, high: 3, tooMuch: 'kommt zu früh. Heb dir das für später auf.', tooLittle: 'macht müde, bevor es losgeht.' },
    { label: 'Es füllt sich', low: 3, high: 4, tooMuch: 'verschießt den Höhepunkt schon jetzt.', tooLittle: 'bremst, gerade als es voll wird.' },
    { label: 'Höhepunkt', low: 5, high: 5, tooLittle: 'ist nett, aber kein Höhepunkt.' },
    { label: 'Luft holen', low: 3, high: 4, tooMuch: 'lässt niemanden verschnaufen.', tooLittle: 'ist mehr als Luft holen, da gehen die Ersten.' },
    { label: 'Letzter Song', low: 1, high: 4, tooMuch: 'schickt alle hellwach nach Hause.' },
  ];
  const FIRST_TRY = ['blitzeis', 'sonntag', 'discokugel', 'gummistiefel', 'kellertreppe', 'strandkorb'];
  const SUGGESTION = ['hinterhof', 'nachtbus', 'morgenlicht', 'rolltreppe', 'discokugel', 'zebra'];

  const songOf = (name) => songs.find((song) => song.name === name);

  /**
   * @param {{ slots, play, suggest, result }} elements
   * @param {{ play(wanted): Promise<void>, stop(): void, beat(): number }} sound
   */
  function createEvening({ slots, play, suggest, result }, sound) {
    let plan = [...FIRST_TRY];
    let current = -1; // Platz, der gerade zu hören ist
    let isLoading = false; // der nächste Song wird noch berechnet

    const columns = SLOTS.map(({ label }, index) => {
      const column = document.createElement('li');
      column.innerHTML = '<div class="bar"><i></i></div><label><b></b><select></select></label><p class="join"></p>';
      const [bar, field, join] = column.children;
      const [name, select] = field.children;
      name.textContent = label;
      select.append(...songs.map(({ name: value, title }) => new Option(title, value)));
      select.addEventListener('change', () => { plan[index] = select.value; stop(); show(); });
      slots.append(column);
      return { column, fill: bar.firstElementChild, select, join };
    });

    /** Der erste Satz, der dem Abend hilft. */
    function review() {
      const twice = plan.find((name, index) => plan.indexOf(name) !== index);
      if (twice) return `„${songOf(twice).title}“ läuft zweimal.`;
      for (const [index, { low, high, tooMuch, tooLittle }] of SLOTS.entries()) {
        const energy = ENERGY[plan[index]];
        if (energy > high) return `„${songOf(plan[index]).title}“ ${tooMuch}`;
        if (energy < low) return `„${songOf(plan[index]).title}“ ${tooLittle}`;
      }
      const clashes = plan.slice(1).filter((name, index) => !keyClock.isMatch(songOf(plan[index]).code, songOf(name).code)).length;
      if (clashes) return `Die Kurve stimmt. ${clashes === 1 ? 'An einer Stelle' : `An ${clashes} Stellen`} passt die Tonart nicht. Dort hilft ein kurzer Übergang oder ein Effekt aus Station 6.`;
      return 'So wird es ein Abend: Er fängt leise an, hat einen Höhepunkt und lässt Luft. Die Tonarten passen auch noch.';
    }

    function show() {
      columns.forEach(({ column, fill, select, join }, index) => {
        const song = songOf(plan[index]);
        const next = songOf(plan[index + 1]);
        select.value = song.name;
        fill.style.height = `${ENERGY[song.name] * 20}%`;
        fill.style.background = song.color;
        column.classList.toggle('is-current', index === current);
        const isJoined = next && keyClock.isMatch(song.code, next.code);
        join.textContent = next ? `${song.code} zu ${next.code}: ${isJoined ? 'passt' : 'reibt sich'}` : `${song.code}, Feierabend`;
        join.classList.toggle('is-rough', Boolean(next) && !isJoined);
      });
      result.textContent = review();
      play.textContent = current < 0 ? 'Abend anspielen' : 'Stopp';
    }

    async function playSlot(index) {
      if (index === plan.length) { finish(); return; }
      current = index;
      isLoading = true;
      show();
      const song = songOf(plan[index]);
      await sound.play({ a: { song, tempo: song.tempo }, b: null });
      if (current === index) isLoading = false;
    }

    function finish() {
      sound.stop();
      stop();
    }

    /** Ein anderer Teil der Seite möchte spielen. */
    function stop() {
      current = -1;
      show();
    }

    /** Regelmäßig aufrufen, solange der Abend läuft. */
    function follow() {
      if (current >= 0 && !isLoading && sound.beat() >= BEATS) playSlot(current + 1);
    }

    play.addEventListener('click', () => (current < 0 ? playSlot(0) : finish()));
    suggest.addEventListener('click', () => { if (current >= 0) finish(); plan = [...SUGGESTION]; show(); });
    show();
    return { stop, follow, get isPlaying() { return current >= 0; } };
  }

  window.Studio.createEvening = createEvening;
})();
