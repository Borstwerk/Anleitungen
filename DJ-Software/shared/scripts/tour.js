/*
 * Ablauf eines Rundgangs in Schritten, für alle Stationen.
 * Ein Schritt hat `name`, `title`, `text`, `goals` und `praise`. Ziele sind der Reihe nach dran, jedes hat `text`,
 * `point` (Teil, auf das der Zeiger zeigt) und `isMet(context)`. In `context.memory` darf ein Ziel sich etwas merken.
 */
(() => {
  'use strict';

  const { storage, createChips } = window.Studio;

  /**
   * @param {object} options
   * @param {object[]} options.steps
   * @param {object} options.freePlay was nach dem letzten Schritt da steht, mit `title` und `text`
   * @param {string} options.storageKey merkt sich geschaffte Schritte
   * @param {(step: object, goal: object) => { text: string, point: string } | null} options.findObstacle was vor dem Ziel noch fehlt
   * @param {(goal: object) => void} options.onGoal direkt nach einem erreichten Ziel
   * @param {() => void} options.onChange nach jedem erreichten Ziel und jedem Wechsel
   */
  function createTour({ steps, freePlay, storageKey, findObstacle = () => null, onGoal = () => {}, onChange }) {
    const saved = storage.read(storageKey);
    const done = new Set(steps.map(({ name }) => name).filter((name) => saved.done?.includes(name)));
    let index = steps.findIndex(({ name }) => !done.has(name)); // -1 heißt frei spielen
    let goalIndex = 0;
    let isComplete = false; // alle Ziele des Schritts erreicht
    let memory = {};

    const current = () => steps[index] ?? freePlay;
    const goal = () => (isComplete ? null : steps[index]?.goals[goalIndex] ?? null);
    const obstacle = () => (goal() ? findObstacle(current(), goal()) : null);

    function go(next) {
      index = next < steps.length ? next : -1;
      goalIndex = 0;
      isComplete = false;
      memory = {};
      onChange();
    }

    /** Prüft das laufende Ziel. In jedem Bild oder nach jeder Handlung aufrufen. */
    function check(context) {
      const task = goal();
      if (!task || obstacle() || !task.isMet({ ...context, memory })) return;
      goalIndex++;
      memory = {};
      if (goalIndex === current().goals.length) {
        isComplete = true;
        done.add(current().name);
        storage.write(storageKey, { done: [...done] });
      }
      onGoal(task);
      onChange();
    }

    return {
      steps, check, go,
      isDone: (name) => done.has(name),
      get index() { return index; },
      get step() { return current(); },
      get goal() { return goal(); },
      get isComplete() { return isComplete; },
      /** Was gerade zu tun ist, nach dem letzten Ziel das Lob. */
      get message() { return obstacle()?.text ?? goal()?.text ?? (isComplete ? current().praise : ''); },
      /** Teil, auf das der Zeiger zeigt. */
      get target() { return (obstacle() ?? goal())?.point ?? null; },
    };
  }

  /**
   * Zeigt den Rundgang auf der Seite: Nummern, Text, Ziel und Bedienelemente des Schritts.
   * @param {{ steps, title, text, goal, controls, next, skip }} elements
   * @param {(index: number) => void} options.onStep eine Nummer oder „Alles aufbauen“ wurde gedrückt
   * @param {() => void} options.onNext nach dem Weitergehen
   * @param {(step: object, container: HTMLElement) => (state: any) => void} options.buildControls gibt eine Funktion zurück, die sie aktualisiert
   */
  function createTourPanel(elements, tour, { onStep, onNext, buildControls, nextLabel }) {
    const { steps } = tour;
    const numbers = createChips(elements.steps, steps.map(({ title }, index) => ({ label: String(index + 1), title, index })), ({ index }) => onStep(index));
    numbers.forEach(({ chip, title, index }) => chip.setAttribute('aria-label', `Schritt ${index + 1}: ${title}`));
    let shownStep = null;
    let updateControls = () => {};

    const write = (element, text) => { if (element.textContent !== text) element.textContent = text; };

    function show(state) {
      const { step, index, isComplete } = tour;
      // Bedienelemente entstehen nur beim Wechsel neu, sonst ginge der Fokus verloren.
      if (step !== shownStep) {
        shownStep = step;
        elements.controls.replaceChildren();
        updateControls = buildControls(step, elements.controls);
      }
      updateControls(state);
      numbers.forEach(({ chip, index: position }) => {
        chip.setAttribute('aria-current', position === index ? 'step' : 'false');
        chip.classList.toggle('is-done', tour.isDone(steps[position].name));
      });
      write(elements.title, step.title);
      write(elements.text, step.text);
      write(elements.goal, tour.message);
      elements.goal.classList.toggle('is-done', isComplete);
      elements.next.hidden = !isComplete;
      write(elements.next, index === steps.length - 1 ? 'Frei spielen' : nextLabel);
      elements.skip.hidden = index < 0 || isComplete;
    }

    elements.next.addEventListener('click', () => {
      tour.go(tour.index + 1);
      // Der Knopf verschwindet, also springt der Fokus auf den neuen Schritt.
      elements.title.focus({ preventScroll: true });
      onNext();
    });
    elements.skip.addEventListener('click', () => onStep(steps.length));

    return { show };
  }

  Object.assign(window.Studio, { createTour, createTourPanel });
})();
