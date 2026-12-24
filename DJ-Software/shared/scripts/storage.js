/* Speicher im Browser. Mehrere Bausteine teilen sich ein Fach, deshalb ändert `write` nur die genannten Felder. */
(() => {
  'use strict';

  /** Ist der Speicher gesperrt oder der Inhalt unlesbar, geht es mit einem leeren Fach weiter. */
  function read(key) {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      return saved && typeof saved === 'object' ? saved : {};
    } catch {
      return {};
    }
  }

  function write(key, changes) {
    try {
      localStorage.setItem(key, JSON.stringify({ ...read(key), ...changes }));
    } catch { /* Ohne Speicher gilt der Stand bis zum Schließen der Seite. */ }
  }

  window.Studio.storage = { read, write };
})();
