/* Drei Aufträge am Tresor. Jeder stellt eine Ausgangslage ein und erkennt selbst, wann er gelöst ist. */
(() => {
  'use strict';

  const { inspect } = window.Studio.remixRules;

  const jobs = [
    {
      name: 'house', title: 'Der Tanzflur',
      task: 'Der Gesang soll mit 124 BPM über einen House-Beat laufen und seine Tonhöhe behalten. Gerade hängt der Riemen am Rad.',
      start: { tempo: 100, mode: 'resample', pitch: 0, chords: 'orig', beat: 'house' },
      isSolved: ({ tempo, pitch, chords }) => tempo === 124 && pitch === 0 && chords === 'orig',
      answer: 'Riemen ab. Mit Stretch steigt nur das Tempo, das Rad bleibt stehen. Mit Resample läge der Gesang fast vier Halbtöne zu hoch.',
    },
    {
      name: 'record', title: 'Der Plattentrick',
      task: 'Die Akkorde stehen in c-Moll, der Gesang in a-Moll. Lass den Riemen dran und bring ihn nur mit dem Tempo hinauf.',
      start: { tempo: 100, mode: 'resample', pitch: 0, chords: 'cm', beat: 'hiphop' },
      isSolved: ({ tempo, mode, chords }) => tempo > 100 && mode === 'resample' && chords === 'cm',
      answer: '119 BPM. Von A nach C sind es drei Halbtöne, und 19 Prozent schneller klingt genau drei Halbtöne höher. Ein BPM daneben, und es schwebt.',
    },
    {
      name: 'stranger', title: 'Das fremde Schloss',
      task: 'Die neuen Akkorde stehen in a#-Moll. Das Tempo bleibt bei 124. Welche Schraube fehlt? Gesucht ist der kürzeste Weg.',
      start: { tempo: 124, mode: 'stretch', pitch: 0, chords: 'wrong', beat: 'house' },
      isSolved: ({ tempo, mode, pitch, chords }) => tempo === 124 && mode === 'stretch' && pitch === 1 && chords === 'wrong',
      answer: 'Die Tonhöhe. Ein Halbton nach oben macht aus a-Moll a#-Moll. In FL Studio ist das Pitch +1 in den Eigenschaften des Clips.',
    },
  ];

  /**
   * @param {HTMLElement} container
   * @param {{ solved: string[], onStart: (start: object) => void, onSolve: (solved: string[]) => void }} options
   */
  function createJobs(container, { solved, onStart, onSolve }) {
    let active = null;

    const rows = jobs.map((job) => {
      const row = document.createElement('li');
      row.innerHTML = `<h3>${job.title}</h3><div><p>${job.task}</p><p class="job-answer" aria-live="polite"></p></div>`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button';
      button.addEventListener('click', () => {
        active = job;
        onStart(job.start);
        render();
      });
      row.append(button);
      container.append(row);
      return { job, row, button, answer: row.querySelector('.job-answer') };
    });

    function render() {
      rows.forEach(({ job, row, button, answer }) => {
        const isSolved = solved.includes(job.name);
        row.classList.toggle('is-solved', isSolved);
        row.classList.toggle('is-active', job === active);
        button.textContent = isSolved ? 'Noch einmal' : 'Einstellen';
        answer.textContent = isSolved && job !== active ? `Geknackt. ${job.answer}` : '';
      });
    }

    render();
    return {
      /** Nach jeder Änderung am Tresor. @returns {boolean} ob der laufende Auftrag gerade gelöst wurde */
      check(remix) {
        if (!active || !inspect(remix).isOpen || !active.isSolved(remix)) return false;
        solved = [...new Set([...solved, active.name])];
        active = null;
        onSolve(solved);
        render();
        return true;
      },
      get active() { return active; },
    };
  }

  window.Studio.createJobs = createJobs;
})();
