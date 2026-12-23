/* Lernteil jeder Anleitung, also was über das Labor hinausgeht: Mac oder Windows, Übungen abhaken, Station abschließen, weiter im Lernpfad. */
(() => {
  'use strict';

  const { stations, storage, createProgress, createLearningPath, createLookupPath } = window.Studio;

  const HELP_KEY = 'fl-lernhilfe-v1'; // Einstellung aller Anleitungen

  /** Tasten stehen im HTML in Mac-Schreibweise, `data-windows` nennt die Entsprechung. `onSystem` meldet jede Wahl, auch die erste. */
  function setupSystemSwitch(onSystem) {
    const caps = [...document.querySelectorAll('[data-windows]')].map((node) => ({ node, mac: node.textContent }));
    const inputs = document.querySelectorAll('[name=system]');
    const requested = new URLSearchParams(window.location.search).get('os') ?? storage.read(HELP_KEY).os;
    const detected = navigator.userAgent.includes('Windows') ? 'Windows' : 'macOS';

    function apply(system) {
      const isWindows = system === 'Windows';
      caps.forEach(({ node, mac }) => { node.textContent = isWindows ? node.dataset.windows : mac; });
      document.querySelectorAll('[data-only]').forEach((node) => { node.hidden = node.dataset.only !== system; });
      inputs.forEach((input) => { input.checked = input.value === system; });
      onSystem?.(system);
    }

    inputs.forEach((input) => input.addEventListener('change', () => {
      storage.write(HELP_KEY, { os: input.value });
      apply(input.value);
    }));
    apply(['macOS', 'Windows'].includes(requested) ? requested : detected);
  }

  /** Häkchen heißen nach ihrer Nummer oder nach `data-check`, wenn die Seite eigene Namen vergibt. */
  function setupExercises(checksKey, checksField) {
    const boxes = [...document.querySelectorAll('#exercises input')];
    const checks = { ...storage.read(checksKey)[checksField] };

    function renderCount() {
      const count = boxes.filter((box) => box.checked).length;
      document.getElementById('exercise-count').textContent = count === boxes.length
        ? 'Alle geschafft.' : `${count} von ${boxes.length} erledigt`;
    }

    boxes.forEach((box, index) => {
      const name = box.dataset.check ?? index;
      box.checked = Boolean(checks[name]);
      box.addEventListener('change', () => {
        checks[name] = box.checked;
        storage.write(checksKey, { [checksField]: checks });
        renderCount();
      });
    });
    renderCount();
  }

  function setupStation(folder) {
    const station = stations.findIndex((entry) => entry.folder === folder);
    const box = document.getElementById('station-done');
    const progress = createProgress(render);
    const path = createLearningPath(folder, progress);

    function render() {
      box.checked = progress.isDone(station);
      path.render();
    }

    box.addEventListener('change', () => progress.setDone(station, box.checked));
    render();
  }

  /**
   * @param {{ folder: string, checksKey: string, checksField?: string }} guide Ordner der Station, Speicherplatz der Häkchen
   *   und ihr Name darin
   */
  window.Studio.setupCourse = ({ folder, checksKey, checksField = 'checks' }) => {
    setupSystemSwitch();
    setupExercises(checksKey, checksField);
    setupStation(folder);
  };

  /** Seiten zum Nachschlagen haben keine Übungen und keine eigene Taste zum Abhaken. */
  window.Studio.setupLookupPage = ({ onSystem }) => {
    setupSystemSwitch(onSystem);
    const progress = createProgress(() => path.render());
    const path = createLookupPath(progress);
  };
})();
