/* Reglerkurven einer Nummer, gezeichnet wie Automation-Clips in der Playlist: 16 Takte, je Regler eine Spur. */
(() => {
  'use strict';

  const { TIMES, settingsAt, SONG_TEMPO, RAMP_TEMPO } = window.Studio.actRules;

  const LANES = {
    aLevel: { label: 'Lautstärke A', song: 'a' },
    bLevel: { label: 'Lautstärke B', song: 'b' },
    aBass: { label: 'Bass A', song: 'a' },
    bBass: { label: 'Bass B', song: 'b' },
    aThin: { label: 'Hochpass A', song: 'a' },
    aEcho: { label: 'Echo A', song: 'a' },
    aVoice: { label: 'Gesang A', song: 'a' },
    bBand: { label: 'Musik B', song: 'b' },
    roll: { label: 'Loop-Roll A', song: 'a' },
    tempo: { label: 'Tempo', song: 'both', scale: (value) => (value - SONG_TEMPO) / (RAMP_TEMPO - SONG_TEMPO) },
  };
  const POINTS_PER_BAR = 64;
  const LANE = { top: 0.1, height: 0.8 };

  /** Fläche unter der Kurve, dazu die Linie allein. Ein Takt ist eine Einheit breit. */
  function trace(act, control) {
    const { scale = (value) => value } = LANES[control];
    const line = Array.from({ length: TIMES.total * POINTS_PER_BAR + 1 }, (_, index) => {
      const bar = index / POINTS_PER_BAR;
      return `${bar} ${(LANE.top + (1 - scale(settingsAt(act, bar)[control])) * LANE.height).toFixed(3)}`;
    }).join('L');
    return { line: `M${line}`, area: `M0 1L${line}L${TIMES.total} 1Z` };
  }

  function createLane(act, control) {
    const { label, song } = LANES[control];
    const { line, area } = trace(act, control);
    const lane = document.createElement('div');
    lane.className = `lane is-${song}`;
    lane.innerHTML = `<span>${label}</span><svg viewBox="0 0 ${TIMES.total} 1" preserveAspectRatio="none" aria-hidden="true"><path class="area" d="${area}"/><path class="line" d="${line}"/></svg>`;
    return lane;
  }

  /** @param {(bar: number) => void} onJump springt zu einem Takt */
  function createCurves(container, onJump) {
    const ruler = document.createElement('div');
    ruler.className = 'ruler';
    const bars = Array.from({ length: TIMES.total }, (_, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = index + 1;
      button.setAttribute('aria-label', `Ab Takt ${index + 1} abspielen`);
      button.addEventListener('click', () => onJump(index));
      ruler.append(button);
      return button;
    });
    const lanes = document.createElement('div');
    lanes.className = 'lanes';
    const head = document.createElement('i');
    head.className = 'playhead';
    container.append(ruler, lanes);

    return {
      showAct(act) { lanes.replaceChildren(...act.controls.map((control) => createLane(act, control)), head); },
      /** @param {number | null} bar Stelle in Takten, null blendet die Linie aus */
      showBar(bar) {
        head.hidden = bar === null;
        if (bar !== null) head.style.setProperty('--at', bar / TIMES.total);
        bars.forEach((button, index) => button.classList.toggle('is-now', bar !== null && index === Math.floor(bar)));
      },
    };
  }

  window.Studio.createCurves = createCurves;
  window.Studio.laneLabels = Object.fromEntries(Object.entries(LANES).map(([control, { label }]) => [control, label]));
})();
