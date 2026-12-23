/* Rechnet vor, wie viel Arbeit ein Absturz kostet, je nach Einstellung für automatische Backups. */
(() => {
  'use strict';

  const { createChips } = window.Studio;

  const SPAN = 60; // Minuten auf der Zeitleiste
  const PLAYING = 12; // so lange lief der Song zuletzt ohne Pause

  /** Stufen aus den File settings. `waits`: Solange der Song läuft, wird das Backup verschoben. */
  const levels = [
    { name: 'Never', every: null, note: 'Es gibt nur alle 10 Minuten eine Erinnerung.' },
    { name: 'Rarely', every: 15, waits: true, note: 'Alle 15 Minuten.' },
    { name: 'Occasionally', every: 10, waits: true, note: 'Alle 10 Minuten.' },
    { name: 'Regularly', every: 5, waits: true, note: 'Alle 5 Minuten.' },
    { name: 'Frequently', every: 5, waits: false, note: 'Alle 5 Minuten und vor riskanten Schritten, auch während der Song läuft.' },
    { name: 'Very frequently', every: 1, waits: false, note: 'Jede Minute und vor riskanten Schritten.' },
  ].map((level) => ({ ...level, label: level.name }));

  /** Zeitpunkte der Backups in Minuten seit dem letzten Speichern von Hand. */
  function listBackups({ every, waits }, crash, isPlaying) {
    if (!every) return [];
    const end = waits && isPlaying ? crash - PLAYING : crash;
    return Array.from({ length: Math.max(Math.floor(end / every), 0) }, (_, index) => (index + 1) * every);
  }

  const minutes = (count) => (count === 1 ? '1 Minute' : `${count} Minuten`);

  function createBackupLab() {
    const element = (id) => document.getElementById(id);
    let level = levels[1];

    const chips = createChips(element('backup-levels'), levels, (entry) => { level = entry; render(); });

    function render() {
      const crash = Number(element('crash').value);
      const isPlaying = element('was-playing').checked;
      const backups = listBackups(level, crash, isPlaying);
      const last = backups.at(-1) ?? 0;
      const at = (minute) => `${(minute / SPAN) * 100}%`;
      element('crash-value').textContent = minutes(crash);
      element('timeline').innerHTML = `
        <i class="lost" style="left:${at(last)};width:${at(crash - last)}"></i>
        <i class="save" style="left:0"></i>
        ${backups.map((minute) => `<i class="save is-auto" style="left:${at(minute)}"></i>`).join('')}
        <i class="crash" style="left:${at(crash)}"></i>`;
      element('backup-loss').textContent = crash === last ? 'Nichts verloren.' : `${minutes(crash - last)} Arbeit verloren.`;
      element('backup-note').textContent = level.note + (level.waits && isPlaying ? ' Weil der Song lief, kam in den letzten 12 Minuten keins dazu.' : '');
      chips.forEach(({ name, chip }) => chip.setAttribute('aria-pressed', String(name === level.name)));
    }

    element('crash').addEventListener('input', render);
    element('was-playing').addEventListener('change', render);
    render();
  }

  Object.assign(window.Studio, { createBackupLab, listBackups, backupLevels: levels });
})();
