/* Übung „Die Eins treffen“: Song A läuft, ein Druck holt Song B herein. Gemessen wird der Abstand zum nächsten Phrasenanfang. */
(() => {
  'use strict';

  const { STEPS_PER_BAR, LOOP_STEPS, TEMPO } = window.Studio.songGrid;

  const PHRASE_BARS = 8;
  const BEAT = 4;
  const PHRASE = PHRASE_BARS * STEPS_PER_BAR;
  const TOLERANCE = 2; // Sechzehntel, etwa eine Viertelsekunde
  const FILL = [PHRASE - 8, PHRASE - 6, PHRASE - 4, PHRASE - 3, PHRASE - 2, PHRASE - 1];

  const plural = (count, one, many) => `${count === 1 ? one : `${count.toLocaleString('de-DE')} ${many}`}`;

  /** Text zum Abstand. @param {number} delta Sechzehntel, negativ ist zu früh */
  function describe(delta) {
    if (Math.abs(delta) <= TOLERANCE) return 'Genau auf der Eins. So klingt ein Wechsel gewollt.';
    const beats = Math.max(0.5, Math.round(Math.abs(delta) / BEAT * 2) / 2);
    const isWholeBars = beats % 4 === 0;
    const amount = isWholeBars ? plural(beats / 4, 'Ein Takt', 'Takte') : (beats === 0.5 ? 'Ein halber Schlag' : plural(beats, 'Ein Schlag', 'Schläge'));
    const tail = isWholeBars ? 'Der Beat läuft durch, trotzdem kommt B an der falschen Stelle.' : 'Die Eins verrutscht.';
    return `${amount} ${delta < 0 ? 'zu früh' : 'zu spät'}. ${tail}`;
  }

  /**
   * @param {{ cells, result, help, jump }} elements
   * @param {{ getStep: () => number, onEnd: () => void }} options
   */
  function createPhraseGame({ cells, result, help, jump }, { getStep, onEnd }) {
    const beats = Array.from({ length: PHRASE_BARS * 4 }, (_, index) => {
      const cell = document.createElement('i');
      if (index % 4 === 0) cell.textContent = index / 4 + 1;
      cells.append(cell);
      return cell;
    });
    let nextPlanned = 0;
    let switchAt = null;
    let hits = 0;
    help.addEventListener('change', () => cells.classList.toggle('is-hidden', !help.checked));

    /** Plan für den Player: A bis zum Wechsel, danach vier Takte B. */
    function plan({ step, time, duration }, { a, b }, setTempo) {
      setTempo(TEMPO);
      nextPlanned = step + 1;
      const isB = switchAt !== null && step >= switchAt;
      a.set({ level: isB ? 0 : 1, bass: 1 }, time);
      b.set({ level: isB ? 1 : 0, bass: 1 }, time);
      if (isB) {
        if (step - switchAt < LOOP_STEPS) b.play({ step: step - switchAt, time, duration });
        if (step === switchAt) b.crash(time);
        return {};
      }
      a.play({ step, time, duration });
      const place = step % PHRASE;
      if (place === 0) a.crash(time);
      if (FILL.includes(place)) a.fill(time, 0.4 + (place - FILL[0]) * 0.07);
      return {};
    }

    function start() {
      switchAt = null;
      nextPlanned = 0;
      result.textContent = 'Zähl mit: acht Takte, dann beginnt eine neue Phrase.';
    }

    function press() {
      if (switchAt !== null) return;
      const step = getStep();
      const nearest = Math.max(PHRASE, Math.round(step / PHRASE) * PHRASE); // Der Anfang zählt nicht als Treffer.
      const delta = step - nearest;
      const isHit = Math.abs(delta) <= TOLERANCE;
      switchAt = isHit ? nearest : Math.ceil(nextPlanned / BEAT) * BEAT;
      hits = isHit ? hits + 1 : 0;
      result.textContent = describe(delta) + (hits > 1 ? ` ${hits} Treffer in Folge.` : '');
      jump.disabled = true;
    }

    function render(isRunning) {
      jump.disabled = !isRunning || switchAt !== null;
      if (!isRunning) beats.forEach((cell) => cell.classList.remove('is-now', 'is-b'));
    }

    /** Läuft bei jedem Bild. */
    function follow() {
      const step = getStep();
      const isB = switchAt !== null && step >= switchAt;
      if (isB && step - switchAt >= LOOP_STEPS) {
        onEnd();
        return;
      }
      const beat = Math.floor(((isB ? step - switchAt : step) % PHRASE) / BEAT);
      beats.forEach((cell, index) => {
        cell.classList.toggle('is-now', index === beat);
        cell.classList.toggle('is-b', isB);
      });
    }

    jump.addEventListener('click', press);
    return { plan, start, press, render, follow };
  }

  Object.assign(window.Studio, { createPhraseGame, describeHit: describe });
})();
