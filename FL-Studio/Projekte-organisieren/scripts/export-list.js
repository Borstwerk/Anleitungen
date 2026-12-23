/* Stellt zusammen, welche Exporte zu deinem Vorhaben passen. Die Namen der Vorhaben stehen so im Speicher. */
(() => {
  'use strict';

  const plans = [
    { name: 'trial', label: 'Ich nutze die Testversion' },
    { name: 'share', label: 'Ich will den Song vorspielen' },
    { name: 'other', label: 'Jemand mischt in einem anderen Programm weiter' },
    { name: 'move', label: 'Ich ziehe auf einen anderen Computer mit FL Studio um' },
    { name: 'reuse', label: 'Ich will Akkorde oder Melodien wiederverwenden' },
    { name: 'done', label: 'Der Song ist fertig' },
  ];

  /** `isNeeded` entscheidet nach den angekreuzten Vorhaben. Tasten in Mac-Schreibweise, dahinter die für Windows. */
  const exports = [
    { title: 'WAV', keys: [['Cmd', 'Strg'], ['R']], text: 'Der ganze Mix in voller Qualität. Lohnt sich immer.', isNeeded: () => true },
    { title: 'MP3', keys: [['Umschalt'], ['Cmd', 'Strg'], ['R']], text: 'Klein genug fürs Handy und zum Verschicken.', isNeeded: ({ share, done }) => share || done },
    { title: 'Einzelspuren', text: 'Beim WAV-Export „Split mixer tracks“ ankreuzen: jede Mixerspur als eigene Datei, ohne die Effekte vom Master.', isNeeded: ({ trial, other, done }) => trial || other || done },
    { title: 'MIDI', keys: [['Umschalt'], ['Cmd', 'Strg'], ['M']], text: 'Nur die Noten, ohne Klang. Vorher eine neue Version speichern: Das nötige Makro „Prepare for MIDI export“ ersetzt alle Kanäle.', isNeeded: ({ trial, reuse, other }) => trial || reuse || other },
    { title: 'Zipped loop package', text: 'Projektdatei und Samples in einer ZIP-Datei. Fremde Plugins und deren Samples fehlen darin.', isNeeded: ({ move, done, trial }) => (move || done) && !trial },
    { title: 'Project bones', text: 'Einstellungen als Presets und Noten als Score-Dateien, zum Ausschlachten für andere Songs.', isNeeded: ({ reuse, trial }) => reuse && !trial },
  ];

  const drawKeys = (keys = []) => keys.map(([mac, windows]) => `<kbd${windows ? ` data-windows="${windows}"` : ''}>${mac}</kbd>`).join(' ');

  /** Alle Exporte stehen von Anfang an in der Liste, damit der Umschalter für Mac und Windows ihre Tasten findet. */
  function createExportList(checked, onChange) {
    let current = checked;
    const boxes = plans.map(({ name, label }) => {
      const row = document.createElement('label');
      row.className = 'check';
      row.innerHTML = `<input type="checkbox"> ${label}`;
      const box = row.firstChild;
      box.checked = Boolean(checked[name]);
      box.addEventListener('change', () => {
        current = { ...current, [name]: box.checked };
        render();
        onChange(current);
      });
      return row;
    });
    const rows = exports.map(({ title, keys, text }) => {
      const row = document.createElement('li');
      row.innerHTML = `<h3>${title} ${drawKeys(keys)}</h3><p>${text}</p>`;
      return row;
    });
    document.getElementById('plans').append(...boxes);
    document.getElementById('exports').append(...rows);

    function render() {
      rows.forEach((row, index) => { row.hidden = !exports[index].isNeeded(current); });
      document.getElementById('trial-note').hidden = !(current.trial && (current.move || current.reuse || current.done));
    }
    render();
  }

  window.Studio.createExportList = createExportList;
})();
