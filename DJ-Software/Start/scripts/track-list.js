/* Die Rückseite der Hülle: alle Stationen mit Link, Hörprobe und Häkchen. */
(() => {
  'use strict';

  /** @param {{ onPlay(index), onDone(index, isDone) }} handlers */
  function createTrackList(container, stations, { onPlay, onDone }) {
    const rows = stations.map(({ folder, title, state, color, lesson }, index) => {
      const row = document.createElement('li');
      row.className = `track is-${state}`;
      row.style.setProperty('--track', color);
      const isReady = state === 'ready';
      row.innerHTML = `
        <b class="track-number">${index + 1}</b>
        <div>
          <h3>${isReady ? `<a href="../${folder}/index.html">${title}</a>` : title}</h3>
          <p>${lesson}</p>
        </div>
        ${isReady ? `
        <button type="button" class="chip" aria-label="Rille ${index + 1} anspielen">Anspielen</button>
        <label class="check"><input type="checkbox" aria-label="Station ${index + 1} geschafft"> geschafft</label>` : '<p class="track-open">kommt noch</p>'}`;
      const [button, box] = [row.querySelector('button'), row.querySelector('input')];
      button?.addEventListener('click', () => onPlay(index));
      box?.addEventListener('change', () => onDone(index, box.checked));
      container.append(row);
      return { row, button, box };
    });

    return {
      /** @param {{ done: boolean[], playing: number }} state `playing` ist die Rille unter der Nadel oder -1 */
      show({ done, playing }) {
        rows.forEach(({ row, button, box }, index) => {
          if (!button) return;
          box.checked = done[index];
          row.classList.toggle('is-done', done[index]);
          const label = index === playing ? 'Stopp' : 'Anspielen';
          if (button.textContent === label) return;
          button.textContent = label;
          button.setAttribute('aria-label', index === playing ? 'Platte anhalten' : `Rille ${index + 1} anspielen`);
          button.setAttribute('aria-pressed', String(index === playing));
        });
      },
    };
  }

  window.Studio.createTrackList = createTrackList;
})();
