/*
 * Lernstand im Browser: welche Stationen abgehakt sind.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'flstart-v1';
  const { stations, storage } = window.Studio;

  /** @param {() => void} onChange meldet jede Änderung, auch aus einem anderen Tab */
  function createProgress(onChange) {
    const readDone = () => ({ ...storage.read(STORAGE_KEY).done });
    let done = readDone();

    function reload() {
      done = readDone();
      onChange();
    }

    const isDone = (index) => Boolean(done[stations[index]?.folder]);

    function setDone(index, value) {
      // `done` bleibt aktuell, auch wenn der Speicher gesperrt ist. Fremde Häkchen kommen über `reload`.
      done[stations[index].folder] = value;
      storage.write(STORAGE_KEY, { done });
      onChange();
    }

    const doneIndexes = () => stations.map((_, index) => index).filter(isDone);
    /** Nächste offene Station, oder -1, wenn alles geschafft ist. */
    const nextIndex = () => stations.findIndex((_, index) => !isDone(index));

    window.addEventListener('storage', ({ key }) => { if (key === STORAGE_KEY) reload(); });
    // „Zurück“ holt eine Seite manchmal unverändert aus dem Zwischenspeicher des Browsers.
    window.addEventListener('pageshow', ({ persisted }) => { if (persisted) reload(); });

    return { isDone, setDone, doneIndexes, nextIndex };
  }

  window.Studio.createProgress = createProgress;
})();
