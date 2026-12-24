/* Die sechs Programme und ein Umschalter, der sich die Wahl über alle Seiten hinweg merkt. */
(() => {
  'use strict';

  const { storage, createChips } = window.Studio;
  const STORAGE_KEY = 'dj-programm-v1';
  const NOT_FOUND = 'noch nicht geprüft';

  /** Alle Namenslisten des Kurses folgen dieser Reihenfolge. */
  const programs = [
    { name: 'virtualdj', label: 'VirtualDJ' },
    { name: 'djay', label: 'djay Pro' },
    { name: 'rekordbox', label: 'rekordbox' },
    { name: 'serato', label: 'Serato DJ Pro' },
    { name: 'traktor', label: 'Traktor Pro' },
    { name: 'mixxx', label: 'Mixxx' },
  ];

  /** @param {(program: { name: string, label: string }, index: number) => void} onChoose läuft auch für die gemerkte Wahl beim Laden */
  function createProgramSwitch(container, onChoose) {
    const chips = createChips(container, programs, ({ name }) => {
      storage.write(STORAGE_KEY, { name });
      choose(name);
    });

    function choose(name) {
      const index = Math.max(0, programs.findIndex((program) => program.name === name));
      chips.forEach(({ chip }, position) => chip.setAttribute('aria-pressed', String(position === index)));
      onChoose(programs[index], index);
    }

    choose(storage.read(STORAGE_KEY).name);
  }

  /** Zeile „In VirtualDJ: Echo“. `null` heißt: in den gelesenen Quellen nicht gefunden. */
  function createOwnName(container) {
    container.className = 'own-name';
    container.innerHTML = '<span></span><b></b>';
    const [label, value] = container.children;
    return (program, name) => {
      label.textContent = `In ${program.label}: `;
      value.textContent = name ?? NOT_FOUND;
      value.classList.toggle('is-open', !name);
    };
  }

  Object.assign(window.Studio, { djPrograms: programs, createProgramSwitch, createOwnName });
})();
