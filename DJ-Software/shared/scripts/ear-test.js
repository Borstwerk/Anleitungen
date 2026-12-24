/* Hörtest: Der Song läuft einmal unverändert und einmal verändert. Vergleichen, heraushören, antworten. */
(() => {
  'use strict';

  const { createChips } = window.Studio;

  /**
   * @param {{ start, sides: NodeList, answers, result }} elements
   * @param {{ startTheme(), whenReady(action), render() }} stage `startTheme` spielt den Teil, in dem alle Instrumente dabei sind
   * @param {{ name: string, label: string, reason: string }[]} tasks
   * @param {(task: object, isOn: boolean) => void} apply verändert den Song oder nimmt die Änderung zurück
   */
  function createEarTest(elements, stage, tasks, apply) {
    let task = null;
    let hasAnswered = false;
    let score = { right: 0, total: 0 };
    let isRunning = false;

    const chips = createChips(elements.answers, tasks, ({ name }) => answer(name));

    const chosenSide = () => [...elements.sides].find((input) => input.checked).value;

    function applySide() {
      apply(task, chosenSide() === 'changed');
      stage.render();
    }

    function startRound() {
      stage.whenReady(() => {
        const others = tasks.filter((entry) => entry !== task);
        task = others[Math.floor(Math.random() * others.length)];
        hasAnswered = false;
        isRunning = true;
        stage.startTheme();
        elements.sides.forEach((input) => { input.checked = input.value === 'changed'; });
        elements.result.textContent = 'Vergleiche beide Fassungen und tippe auf deine Antwort.';
        applySide();
        show();
      });
    }

    function answer(name) {
      if (!isRunning || hasAnswered) return;
      hasAnswered = true;
      const isRight = name === task.name;
      score = { right: score.right + (isRight ? 1 : 0), total: score.total + 1 };
      elements.result.textContent = `${isRight ? 'Richtig' : `Es war „${task.label}“`}. ${task.reason} Bisher ${score.right} von ${score.total}.`;
      show(name);
    }

    function show(picked = null) {
      const isOpen = isRunning && !hasAnswered;
      elements.start.textContent = isRunning ? 'Nächste Runde' : 'Hörtest starten';
      elements.sides.forEach((input) => { input.disabled = !isRunning; });
      chips.forEach(({ chip, name }) => {
        chip.disabled = !isOpen;
        chip.setAttribute('aria-pressed', String(name === picked));
        chip.classList.toggle('is-right', hasAnswered && name === task?.name);
      });
    }

    /** Wer auf der Bühne eingreift, beendet den Test. Der Song läuft unverändert weiter. */
    function stop() {
      if (!isRunning) return;
      isRunning = false;
      hasAnswered = false;
      apply(task, false);
      elements.result.textContent = '';
      show();
    }

    elements.start.addEventListener('click', startRound);
    elements.sides.forEach((input) => input.addEventListener('change', applySide));
    show();

    return {
      stop,
      get isRunning() { return isRunning; },
      /** Solange geraten wird, darf die Bühne die Lösung nicht zeigen. */
      get isSecret() { return isRunning && !hasAnswered; },
    };
  }

  window.Studio.createEarTest = createEarTest;
})();
