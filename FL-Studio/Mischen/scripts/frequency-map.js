/* „Wer wohnt wo?“: Tonbereich von 20 bis 20.000 Hertz, mit anhörbaren Ausschnitten und dem Platz jeder Spur. */
(() => {
  'use strict';

  const { frequencyBands } = window.Studio;
  const RANGE = { from: 20, to: 20000 };

  /** Wo die Spuren ihren Schwerpunkt haben. Erfahrungswerte. */
  const HOMES = [
    { label: 'Kick', from: 40, to: 120 }, { label: 'Bass', from: 40, to: 300 }, { label: 'Clap und Snare', from: 150, to: 5000 },
    { label: 'Akkorde', from: 120, to: 5000 }, { label: 'Stimme', from: 100, to: 8000 }, { label: 'Hats', from: 4000, to: 16000 },
  ];

  /** Lage in Prozent. Jede Verdopplung der Frequenz ist gleich breit, so wie das Ohr sie hört. */
  const toShare = (frequency) => (Math.log(frequency / RANGE.from) / Math.log(RANGE.to / RANGE.from)) * 100;
  const place = ({ from, to }) => `left:${toShare(from).toFixed(2)}%;width:${(toShare(to) - toShare(from)).toFixed(2)}%`;
  const inHertz = (frequency) => (frequency >= 1000 ? `${(frequency / 1000).toLocaleString('de-DE')} kHz` : `${frequency} Hz`);

  function drawFrequencyMap(container) {
    const bands = frequencyBands.map((band) => `
      <button type="button" class="band" data-sound="band:${band.name}" aria-pressed="false" style="${place(band)}"><b>${band.label}</b><small>ab ${inHertz(band.from)}</small></button>`);
    const homes = HOMES.map((home) => `
      <li><span class="home-bar" style="${place(home)}"></span><span class="home-label" style="left:${toShare(home.from).toFixed(2)}%">${home.label}, ${inHertz(home.from)} bis ${inHertz(home.to)}</span></li>`);
    container.innerHTML = `<div class="bands" role="group" aria-label="Tonbereiche anhören">${bands.join('')}</div><ul class="homes">${homes.join('')}</ul>`;
  }

  window.Studio.drawFrequencyMap = drawFrequencyMap;
})();
