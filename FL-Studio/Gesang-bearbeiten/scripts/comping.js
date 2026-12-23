/* Übung: aus drei Takes die besten vier Stücke wählen. */
(() => {
  'use strict';

  const { takes, waveform, storage } = window.Studio;
  const { PARTS } = takes;
  const NONE = -1; // gespeicherter Wert für „nichts gewählt“

  const FLAWS = {
    clean: { label: 'sauber', part: {} },
    late: { label: 'zu spät', part: { delay: 0.12 } },
    flat: { label: 'zu tief', part: { cents: -55 } },
    sharp: { label: 'zu hoch', part: { cents: 50 } },
    breath: { label: 'lauter Atmer', part: { breath: 0.5 } },
  };
  /** Je Take ein Fehler pro Stück. Jedes Stück ist in genau einem Take sauber. */
  const TAKES = [
    ['clean', 'breath', 'flat', 'clean'],
    ['late', 'clean', 'sharp', 'breath'],
    ['flat', 'late', 'clean', 'flat'],
  ];

  function readChoices(key) {
    const { comp } = storage.read(key);
    const isComplete = Array.isArray(comp) && comp.length === PARTS.length;
    return isComplete ? comp.map((take) => (TAKES[take] ? take : NONE)) : PARTS.map(() => NONE);
  }

  const saveChoices = (key, comp) => storage.write(key, { comp });

  /**
   * @param {object} elements grid, status, reveal, reset
   * @param {{ key: string, onChange: () => void }} options `onChange` meldet eine neue Auswahl
   */
  function createComping({ grid, status, reveal, reset }, { key, onChange }) {
    let choices = readChoices(key);
    let isRevealed = false;
    let recordings = null;

    const cells = TAKES.map((flaws, take) => {
      const row = document.createElement('div');
      row.className = 'take';
      row.innerHTML = `<button type="button" class="chip" data-sound="take:${take}" aria-pressed="false">Take ${take + 1}</button>`;
      const buttons = PARTS.map(({ text }, part) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'take-part';
        button.innerHTML = `<canvas width="300" height="90" aria-hidden="true"></canvas><b>${text}</b><span class="flaw"></span>`;
        button.setAttribute('aria-label', `${text} aus Take ${take + 1}`);
        button.addEventListener('click', () => choose(part, take));
        row.append(button);
        return button;
      });
      grid.append(row);
      return buttons;
    });

    function choose(part, take) {
      choices[part] = choices[part] === take ? NONE : take;
      saveChoices(key, choices);
      render();
      onChange();
    }

    const isClean = (part) => TAKES[choices[part]]?.[part] === 'clean';

    function describe() {
      const open = choices.filter((take) => take === NONE).length;
      if (isRevealed) {
        const count = choices.filter((_, part) => isClean(part)).length;
        return count === PARTS.length ? 'Alle vier Stücke sind sauber. Das ist dein Comp.' : `${count} von 4 Stücken sind sauber.`;
      }
      if (open) return open === PARTS.length ? 'Wähl für jedes Wort einen Take.' : `Noch ${open === 1 ? 'ein Stück' : `${open} Stücke`} offen.`;
      return 'Alles gewählt. Hör den Comp an und löse dann auf.';
    }

    function render() {
      cells.forEach((buttons, take) => buttons.forEach((button, part) => {
        button.setAttribute('aria-pressed', String(choices[part] === take));
        const flaw = TAKES[take][part];
        button.classList.toggle('is-clean', isRevealed && flaw === 'clean');
        button.querySelector('.flaw').textContent = isRevealed ? FLAWS[flaw].label : '';
      }));
      status.textContent = describe();
      reveal.textContent = isRevealed ? 'Lösung verbergen' : 'Auflösen';
    }

    function drawWaveforms() {
      recordings.forEach((samples, take) => PARTS.forEach((_, part) => {
        const canvas = cells[take][part].querySelector('canvas');
        const pen = canvas.getContext('2d');
        const columns = waveform.measureColumns(samples.subarray(...takes.cutRange(part)), 60).map((peak) => peak * 2.6);
        waveform.drawBars(pen, canvas.width, canvas.height, columns, '#2b1a26');
      }));
    }

    reveal.addEventListener('click', () => { isRevealed = !isRevealed; render(); });
    reset.addEventListener('click', () => {
      choices = PARTS.map(() => NONE);
      isRevealed = false;
      saveChoices(key, choices);
      render();
      onChange();
    });
    render();

    return {
      get isEmpty() { return choices.every((take) => take === NONE); },
      async prepare() {
        recordings = await Promise.all(TAKES.map((flaws) => takes.renderVoice({ parts: flaws.map((flaw) => FLAWS[flaw].part) })));
        drawWaveforms();
      },
      getTake: (take) => recordings[take],
      getComp: () => takes.splice(recordings, choices.map((take) => (take === NONE ? null : take))),
    };
  }

  window.Studio.createComping = createComping;
})();
