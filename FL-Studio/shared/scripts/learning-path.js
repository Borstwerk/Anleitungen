/*
 * Verbindet die Seiten: vor und zurück im Lernpfad, dazu alle Tasten der Maschine mit dem eigenen Stand.
 * Reihenfolge, Farben und Ziele stehen in stations.js.
 */
(() => {
  'use strict';

  const { groups, stations, keys, guideUrl, startUrl } = window.Studio;

  function createLink(className, href, html) {
    const link = document.createElement('a');
    link.className = className;
    link.href = href;
    link.innerHTML = html;
    return link;
  }

  function createKey(key, index, current) {
    const isStation = index < stations.length;
    const link = createLink('pad', isStation ? guideUrl(key.folder) : startUrl(), `<b>${isStation ? index + 1 : '?'}</b><span>${key.keyLabel}</span>`);
    link.style.setProperty('--pad', groups[key.group].color);
    if (index === current) link.setAttribute('aria-current', 'page');
    return link;
  }

  const stationLink = (index, label) => createLink('', guideUrl(stations[index].folder), `<small>${label} Station ${index + 1}</small> ${stations[index].title}`);
  const machineLink = (folder) => createLink('', startUrl(folder), '<small>Zurück zur Maschine</small> Alle Stationen');

  /**
   * Abschnitt am Ende der Seite: links der Text, rechts die Tasten.
   * @param {{ current: number, folder?: string, title: string, intro: string, describe: () => string }} section
   *   `current` ist die Taste dieser Seite, `folder` ihre Station, falls sie eine ist
   */
  function createSection(progress, { current, folder, title, intro, describe }) {
    const links = keys.map((key, index) => createKey(key, index, current));

    document.querySelector('.home').href = startUrl(folder);
    const section = document.getElementById('song');
    section.innerHTML = `
      <div>
        <h2 id="your-song-title">${title}</h2>
        <p>${intro}</p>
        <p id="song-status" aria-live="polite"></p>
        <a class="button" href="${startUrl(folder)}">Song anhören</a>
      </div>
      <nav class="keys" aria-label="Alle Stationen"></nav>`;
    section.querySelector('nav').append(...links);

    function render() {
      stations.forEach(({ title: name }, index) => {
        const isDone = progress.isDone(index);
        links[index].classList.toggle('is-done', isDone);
        links[index].setAttribute('aria-label', `Station ${index + 1}: ${name}${isDone ? ', erledigt' : ''}`);
      });
      document.getElementById('song-status').textContent = describe();
    }

    render();
    return { render };
  }

  /**
   * @param {string} folder Ordner der geöffneten Station
   * @param {ReturnType<typeof window.Studio.createProgress>} progress
   */
  function createLearningPath(folder, progress) {
    const current = stations.findIndex((station) => station.folder === folder);
    const { track, trackDetail } = stations[current];
    const neighbour = (index, label) => (stations[index] ? stationLink(index, label) : machineLink(folder));
    document.getElementById('path').append(neighbour(current - 1, 'Zurück zu'), neighbour(current + 1, 'Weiter mit'));

    function describe() {
      const count = progress.doneIndexes().length;
      if (count === stations.length) return 'Alle 15 Spuren spielen mit. Der Song ist fertig.';
      if (progress.isDone(current)) return `Sie spielt schon mit. ${count} von ${stations.length} Spuren gehören dir.`;
      return `Hake die Station oben ab, dann spielt sie mit. Bisher hast du ${count} von ${stations.length} Spuren.`;
    }

    return createSection(progress, { current, folder, title: 'Dein Song', intro: `Die Spur dieser Station heißt <b>${track}</b>. ${trackDetail}`, describe });
  }

  /**
   * Für Seiten zum Nachschlagen. Sie gehören zur letzten Taste und haben keine Nachbarn, dafür geht es zur nächsten offenen Station.
   * @param {ReturnType<typeof window.Studio.createProgress>} progress
   */
  function createLookupPath(progress) {
    const next = progress.nextIndex();
    document.getElementById('path').append(machineLink(), stationLink(Math.max(next, 0), next < 0 ? 'Noch mal von vorn mit' : 'Weiter mit'));
    return createSection(progress, {
      current: stations.length, title: 'Zurück zur Musik', intro: 'Diese Seite gehört zu keiner Station. Such dir aus, wo du weitermachst.',
      describe: () => `Bisher hast du ${progress.doneIndexes().length} von ${stations.length} Spuren.`,
    });
  }

  Object.assign(window.Studio, { createLearningPath, createLookupPath });
})();
