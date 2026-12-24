/* Abschnitt „Vier Wege hinaus“: Übergang wählen, vorspielen lassen und auf dem Fahrplan mitlesen, was wann passiert. */
(() => {
  'use strict';

  const { transitions, controlAt, createChips, createAutopilot, tracks, TRANSITION } = window.Studio;

  const LANES = [
    { label: 'A Lautstärke', path: 'a.fader', deck: 'a', min: 0 },
    { label: 'A Bass', path: 'a.low', deck: 'a', min: -1 },
    { label: 'Effekt auf A', deck: 'a' },
    { label: 'B Lautstärke', path: 'b.fader', deck: 'b', min: 0 },
    { label: 'B Bass', path: 'b.low', deck: 'b', min: -1 },
  ];
  const STEP = 0.5; // Schläge zwischen zwei Punkten einer Kurve
  const share = (beat) => `${(beat / TRANSITION.total) * 100}%`;

  /** Umriss einer Kurve als Fläche, in Prozent. Vor seinem Start ist ein Song nicht zu hören. */
  function areaOf(transition, { path, deck, min }) {
    const points = [];
    for (let beat = 0; beat <= TRANSITION.total; beat += STEP) {
      const isSilent = deck === 'b' ? beat < transition.startB.at : beat > (transition.endA ?? TRANSITION.total) || controlAt(transition, 'a.fader', beat) <= 0;
      const value = isSilent ? 0 : controlAt(transition, path, beat) - min;
      points.push(`${share(beat)} ${100 - Math.max(value, 0) * 100}%`);
    }
    return `polygon(0% 100%, ${points.join(', ')}, 100% 100%)`;
  }

  /**
   * @param {{ choices, story, plan, play }} elements
   * @param {{ booth, whenReady(action), onStart(), onEnd(), render() }} stage
   */
  function createTransitionPanel(elements, { booth, whenReady, onStart, onEnd, render }) {
    let chosen = transitions[1];
    let autopilot = null;
    const chips = createChips(elements.choices, transitions, (transition) => {
      const wasRunning = Boolean(autopilot?.current);
      chosen = transition;
      drawPlan();
      if (wasRunning) start();
      else render();
    });
    const lanes = LANES.map((lane) => {
      const row = document.createElement('div');
      row.className = `lane is-${lane.deck}`;
      row.innerHTML = `<span>${lane.label}</span><div></div>`;
      elements.plan.append(row);
      return { ...lane, field: row.lastElementChild };
    });

    function drawPlan() {
      lanes.forEach(({ field, ...lane }) => {
        field.replaceChildren();
        if (lane.path) {
          const area = document.createElement('i');
          area.style.clipPath = areaOf(chosen, lane);
          field.append(area);
        } else {
          chosen.hints.forEach(([from, to, text]) => {
            const hint = document.createElement('b');
            hint.textContent = text;
            Object.assign(hint.style, { left: share(from), width: share(to - from) });
            field.append(hint);
          });
          if (!chosen.hints.length) field.innerHTML = '<em>keiner, nur die Bässe wechseln</em>';
        }
      });
    }

    function start() {
      whenReady(() => {
        onStart();
        autopilot = createAutopilot({
          now: () => booth.context.currentTime,
          tempo: tracks.a.tempo,
          onStart: (beat) => booth.startDeck('a', beat, true),
          onStartB: (beat) => booth.startDeck('b', beat, true),
          onValue: booth.setControl,
          onKey: booth.setEffect,
          onEnd,
        });
        autopilot.start(chosen);
        render();
      });
    }

    function show() {
      const isPlaying = Boolean(autopilot?.current);
      chips.forEach(({ name, chip }) => chip.setAttribute('aria-pressed', String(name === chosen.name)));
      if (elements.story.textContent !== chosen.story) elements.story.textContent = chosen.story;
      const label = isPlaying ? 'Stopp' : 'Vorspielen';
      if (elements.play.textContent !== label) elements.play.textContent = label;
      elements.plan.classList.toggle('is-playing', isPlaying);
      elements.plan.style.setProperty('--at', autopilot?.progress ?? 0);
    }

    elements.play.addEventListener('click', () => {
      if (!autopilot?.current) return start();
      autopilot.stop();
      onEnd();
      return render();
    });
    elements.plan.style.setProperty('--one', TRANSITION.one / TRANSITION.total);
    drawPlan();
    show();

    return {
      show,
      follow: () => autopilot?.follow(),
      stop: () => autopilot?.stop(),
      get isRunning() { return Boolean(autopilot?.current); },
    };
  }

  window.Studio.createTransitionPanel = createTransitionPanel;
})();
