/* Zählen lernen: die 16 Silben eines Takts, Tempo antippen und typische Tempi. */
(() => {
  'use strict';

  const { TEMPO } = window.Studio.houseSong;
  const element = (id) => document.getElementById(id);

  const SYLLABLES = ['1', 'e', '+', 'a', '2', 'e', '+', 'a', '3', 'e', '+', 'a', '4', 'e', '+', 'a'];
  const TAPS_NEEDED = 4;
  const TAPS_KEPT = 9;
  const PAUSE = 2000; // Millisekunden, nach denen ein neuer Versuch beginnt

  /** Richtwerte. `isHalftime`: fühlt sich halb so schnell an. */
  const genres = [
    { label: 'Hip-Hop, Boom Bap', from: 85, to: 95 },
    { label: 'Pop', from: 100, to: 130 },
    { label: 'House', from: 120, to: 128 },
    { label: 'Techno', from: 125, to: 140 },
    { label: 'Trap', from: 130, to: 150, isHalftime: true },
    { label: 'Dubstep', from: 138, to: 142, isHalftime: true },
    { label: 'Drum and Bass', from: 170, to: 176 },
  ];

  const share = (tempo) => ((tempo - TEMPO.min) / (TEMPO.max - TEMPO.min)) * 100;

  /** Mittlerer Abstand statt Durchschnitt, damit ein verrutschter Tipp nichts verdirbt. */
  function measureTempo(times) {
    const gaps = times.slice(1).map((time, index) => time - times[index]).sort((a, b) => a - b);
    const middle = Math.floor(gaps.length / 2);
    const gap = gaps.length % 2 ? gaps[middle] : (gaps[middle - 1] + gaps[middle]) / 2;
    return Math.round(60000 / gap);
  }

  function createGenreRow({ label, from, to, isHalftime }, onTempo) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'tempo-row';
    row.innerHTML = `<b>${label}</b><span class="tempo-track"><i style="left:${share(from)}%;width:${share(to) - share(from)}%"></i></span><span>${from}–${to}${isHalftime ? ', fühlt sich halb an' : ''}</span>`;
    row.addEventListener('click', () => onTempo(Math.round((from + to) / 2)));
    return row;
  }

  /** @param {(tempo: number) => void} onTempo */
  function createCounting(onTempo) {
    const cells = SYLLABLES.map((syllable) => {
      const cell = document.createElement('span');
      cell.textContent = syllable;
      return cell;
    });
    element('count').append(...cells);
    const rows = genres.map((genre) => createGenreRow(genre, onTempo));
    element('genres').append(...rows);

    let taps = [];
    let current = null;
    element('tap').addEventListener('click', ({ timeStamp }) => {
      if (timeStamp - taps.at(-1) > PAUSE) taps = [];
      taps = [...taps, timeStamp].slice(-TAPS_KEPT);
      const missing = TAPS_NEEDED - taps.length;
      if (missing > 0) {
        element('tap-result').textContent = missing === 1 ? 'Noch einmal.' : `Noch ${missing} Mal.`;
        return;
      }
      const tempo = measureTempo(taps);
      const isInRange = tempo >= TEMPO.min && tempo <= TEMPO.max;
      element('tap-result').textContent = isInRange ? `${tempo} BPM. Das Haus läuft jetzt so schnell.` : `${tempo} BPM. Hier gehen ${TEMPO.min} bis ${TEMPO.max}.`;
      if (isInRange) onTempo(tempo);
    });

    return {
      showTempo(tempo) {
        element('genres').style.setProperty('--tempo', `${share(tempo)}%`);
        rows.forEach((row, index) => row.classList.toggle('is-near', tempo >= genres[index].from && tempo <= genres[index].to));
      },
      /** @param {number | null} step Sechzehntel im Takt */
      showStep(step) {
        if (current !== null) cells[current].classList.remove('is-current');
        if (step !== null) cells[step].classList.add('is-current');
        current = step;
      },
    };
  }

  window.Studio.createCounting = createCounting;
})();
