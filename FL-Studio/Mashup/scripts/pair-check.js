/* Rechner „Passen die beiden zusammen?“ mit dem Rad der 24 Tonarten. */
(() => {
  'use strict';

  const { TEMPO, keys, findKey, relate, findShifts, compareTempo } = window.Studio.pairRules;

  const TEMPO_TITLES = { good: 'Leicht anzupassen', okay: 'Machbar, aber hör auf den Gesang', bad: 'Großer Sprung' };
  const element = (id) => document.getElementById(id);
  const format = (value) => value.toLocaleString('de-DE', { maximumFractionDigits: 1 });
  const signed = (value) => `${value > 0 ? '+' : '−'}${format(Math.abs(value))}`;

  /** 24 Knöpfe in zwei Ringen: außen Dur, innen Moll. */
  function createWheel(container, onPick) {
    const wheel = document.createElement('div');
    wheel.className = 'key-wheel';
    const buttons = keys.map((key) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = key.isMinor ? 'key is-inner' : 'key';
      button.style.setProperty('--at', key.number % 12);
      button.innerHTML = `<b>${key.id}</b><small>${key.note}</small>`;
      button.addEventListener('click', () => onPick(key));
      wheel.append(button);
      return { key, button };
    });
    container.append(wheel);
    return (a, b) => buttons.forEach(({ key, button }) => {
      const isA = key.id === a.id;
      const isB = key.id === b.id;
      button.classList.toggle('is-a', isA);
      button.classList.toggle('is-b', isB);
      button.classList.toggle('is-good', relate(a, key).grade === 'good');
      button.setAttribute('aria-pressed', String(isB));
      button.setAttribute('aria-label', `${key.name}, ${key.id}${isA ? ', Song A' : ''}`);
    });
  }

  function describeTempo(a, { factor, tempo, stretch, middle, grade, drift }) {
    if (Math.abs(stretch) < 0.05) return { title: 'Gleiches Tempo', lines: [factor === 1 ? 'Hier musst du nichts strecken.' : `B zählt ${factor === 2 ? 'doppelt' : 'halb'}, dann passt es ohne Strecken.`] };
    return {
      title: TEMPO_TITLES[grade],
      lines: [
        factor === 1 ? '' : `Zähl B mit ${factor === 2 ? 'doppeltem' : 'halbem'} Tempo, also ${format(tempo)} BPM.`,
        `Ohne Anpassung liegen beide nach acht Takten ${format(drift)} ${format(drift) === '1' ? 'Schlag' : 'Schläge'} auseinander.`,
        `B muss ${format(Math.abs(stretch))} Prozent ${stretch > 0 ? 'schneller' : 'langsamer'} werden. Oder beide treffen sich bei ${format(middle)} BPM.`,
        grade === 'bad' ? 'Besser nacheinander als übereinander: Echo-Out oder harter Schnitt.' : '',
      ],
    };
  }

  function describeKeys(a, b) {
    const { title, detail, grade } = relate(a, b);
    const shifts = grade === 'good' ? [] : findShifts(a, b);
    const advice = shifts.length
      ? `Verschieb B um ${shifts.map(({ shift, key }) => `${signed(shift)} (${key.name})`).join(' oder ')} ${shifts.length === 1 && Math.abs(shifts[0].shift) === 1 ? 'Halbton' : 'Halbtöne'}, dann passt es.`
      : 'Auch zwei Halbtöne Verschiebung helfen nicht. Nimm einen Übergang, bei dem beide nie zusammen klingen.';
    return { grade, title, lines: [`${a.name} und ${b.name}.`, detail, grade === 'good' ? '' : advice] };
  }

  function show(container, grade, { title, lines }) {
    container.dataset.grade = grade;
    container.innerHTML = `<h3>${title}</h3><p>${lines.filter(Boolean).join(' ')}</p>`;
  }

  /**
   * @param {{ a: { bpm, key }, b: { bpm, key } }} pair
   * @param {{ onChange: (pair: object) => void }} options
   */
  function createPairCheck(pair, { onChange }) {
    const sorted = [...keys].sort((left, right) => Number(left.isMinor) - Number(right.isMinor) || left.root - right.root);

    function change(song, changes) {
      pair = { ...pair, [song]: { ...pair[song], ...changes } };
      onChange(pair);
      render();
    }

    ['a', 'b'].forEach((song) => {
      element(`${song}-key`).append(...sorted.map((key) => new Option(`${key.name} (${key.id})`, key.id)));
      element(`${song}-key`).addEventListener('change', ({ target }) => change(song, { key: target.value }));
      const tempo = element(`${song}-bpm`);
      tempo.addEventListener('input', () => {
        if (tempo.value && tempo.valueAsNumber >= TEMPO.min && tempo.valueAsNumber <= TEMPO.max) change(song, { bpm: tempo.valueAsNumber });
      });
      // Beim Verlassen steht wieder ein gültiger Wert im Feld.
      tempo.addEventListener('change', () => { tempo.value = pair[song].bpm; });
    });
    const showWheel = createWheel(element('key-wheel'), (key) => change('b', { key: key.id }));

    function render() {
      const [a, b] = [findKey(pair.a.key), findKey(pair.b.key)];
      ['a', 'b'].forEach((song) => {
        element(`${song}-key`).value = pair[song].key;
        if (document.activeElement !== element(`${song}-bpm`)) element(`${song}-bpm`).value = pair[song].bpm;
      });
      const tempo = compareTempo(pair.a.bpm, pair.b.bpm);
      show(element('tempo-verdict'), tempo.grade, describeTempo(pair.a.bpm, tempo));
      const relation = describeKeys(a, b);
      show(element('key-verdict'), relation.grade, relation);
      showWheel(a, b);
    }

    render();
    return { get keys() { return { a: findKey(pair.a.key), b: findKey(pair.b.key) }; } };
  }

  window.Studio.createPairCheck = createPairCheck;
})();
