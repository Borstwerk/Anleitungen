/* Liste zum Nachschlagen: Wie heißt es im eigenen Programm? */
(() => {
  'use strict';

  const { createProgramSwitch, createOwnName } = window.Studio;

  /**
   * @param {{ list, programs, remark }} elements
   * @param {{ label, use, names: (string | null)[] }[]} entries `names` in der Reihenfolge von `djPrograms`, `null` heißt nicht gefunden
   * @param {Record<string, string>} remarks was im jeweiligen Programm besonders ist
   */
  function createNameTable({ list, programs, remark }, entries, remarks) {
    const rows = entries.map(({ label, use, names }) => {
      const row = document.createElement('li');
      row.innerHTML = `<h3>${label}</h3><p>${use}</p><p></p>`;
      list.append(row);
      return { names, showName: createOwnName(row.lastElementChild) };
    });
    createProgramSwitch(programs, (program, index) => {
      rows.forEach(({ names, showName }) => showName(program, names[index]));
      remark.textContent = remarks[program.name];
    });
  }

  window.Studio.createNameTable = createNameTable;
})();
