/* Abschnitt „Vier Handgriffe“: auswählen, vorspielen und auf dem Fahrplan mitlesen, welches Teil wann steckt. */
(() => {
  'use strict';

  const { recipes, RECIPE_BEATS, stemParts, createChips, createFlatTower } = window.Studio;

  const share = (beat) => `${(beat / RECIPE_BEATS) * 100}%`;

  /** Zeiträume, in denen ein Teil zu hören ist. */
  function spansOf({ changes }, id) {
    const spans = [];
    changes.forEach(([beat, parts], index) => {
      if (!parts.includes(id)) return;
      const end = changes[index + 1]?.[0] ?? RECIPE_BEATS;
      if (spans.at(-1)?.to === beat) spans.at(-1).to = end;
      else spans.push({ from: beat, to: end });
    });
    return spans;
  }

  /**
   * @param {{ choices, story, plan, play, tower }} elements
   * @param {{ start(parts: string[]), change(parts: string[], beat: number), stop(), beatNow(), beatAhead(), levelOf(id, beat) }} sound
   */
  function createRecipePanel(elements, sound) {
    let chosen = recipes[0];
    let position = -1; // Nummer der laufenden Änderung, -1 heißt Stille
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tower = createFlatTower(elements.tower);
    const chips = createChips(elements.choices, recipes, (recipe) => {
      const wasPlaying = position >= 0;
      chosen = recipe;
      drawPlan();
      if (wasPlaying) start();
      else show();
    });
    const lanes = [...stemParts.kinds].reverse().map(({ kind, label }) => {
      const row = document.createElement('div');
      row.className = 'lane';
      row.innerHTML = '<span></span><div></div>';
      row.firstChild.textContent = label;
      elements.plan.append(row);
      return { kind, field: row.lastChild };
    });

    function drawPlan() {
      lanes.forEach(({ kind, field }) => {
        field.replaceChildren(...stemParts.songs.flatMap(({ side }) => spansOf(chosen, stemParts.idOf(side, kind)).map(({ from, to }) => {
          const bar = document.createElement('i');
          bar.className = `is-${side}`;
          Object.assign(bar.style, { left: share(from), width: share(to - from) });
          return bar;
        })));
      });
    }

    function start() {
      position = 0;
      sound.start(chosen.changes[0][1]);
      show();
    }

    /** Ein anderer Teil der Seite möchte spielen. */
    function stop() {
      position = -1;
      show();
    }

    function finish() {
      stop();
      sound.stop();
    }

    /** In jedem Bild aufrufen, solange etwas läuft. Änderungen werden kurz vorher eingeplant. */
    function follow() {
      const next = chosen.changes[position + 1];
      if (next && sound.beatAhead() >= next[0]) {
        position++;
        sound.change(next[1], next[0]);
      }
      if (sound.beatNow() >= RECIPE_BEATS) finish();
      else show();
    }

    function show() {
      const isPlaying = position >= 0;
      const beat = isPlaying ? sound.beatNow() : 0;
      chips.forEach(({ name, chip }) => chip.setAttribute('aria-pressed', String(name === chosen.name)));
      if (elements.story.textContent !== chosen.story) elements.story.textContent = chosen.story;
      const label = isPlaying ? 'Stopp' : 'Vorspielen';
      if (elements.play.textContent !== label) elements.play.textContent = label;
      elements.plan.classList.toggle('is-playing', isPlaying);
      elements.plan.style.setProperty('--at', beat / RECIPE_BEATS);
      tower.show({ parts: new Set(chosen.changes[Math.max(0, position)][1]), isSounding: isPlaying, levelOf: (id) => sound.levelOf(id, beat) }, isCalm);
    }

    elements.play.addEventListener('click', () => (position < 0 ? start() : finish()));
    drawPlan();
    show();
    return { stop, follow, get isPlaying() { return position >= 0; } };
  }

  window.Studio.createRecipePanel = createRecipePanel;
})();
