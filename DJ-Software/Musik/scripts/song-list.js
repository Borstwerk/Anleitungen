/* Dieselben zwölf Songs als Liste, wie im DJ-Programm. Für Tastatur, Touch und die flache Ansicht. */
(() => {
  'use strict';

  /** @param {(name: string) => void} onChoose */
  function createSongList(container, songs, onChoose) {
    const rows = new Map(songs.map(({ name, title, color }) => {
      const row = document.createElement('li');
      row.innerHTML = '<button type="button" class="song"><i></i><span></span><b></b><small></small></button>';
      const [button] = row.children;
      const [mark, label, tempo, code] = button.children;
      mark.style.background = color;
      label.textContent = title;
      button.addEventListener('click', () => onChoose(name));
      return [name, { row, button, tempo, code }];
    }));
    let shownOrder = '';

    function arrange(order) {
      if (String(order) === shownOrder) return;
      shownOrder = String(order);
      // Beim Umhängen verliert der Knopf den Fokus, also danach zurückgeben.
      const focused = document.activeElement;
      container.append(...order.map((name) => rows.get(name).row));
      if (container.contains(focused)) focused.focus({ preventScroll: true });
    }

    const write = (element, text) => { if (element.textContent !== text) element.textContent = text; };

    /** @param {{ order, playing, infoOf, list }} view wie beim Regal */
    function show({ order, playing, infoOf, list }) {
      arrange(order);
      rows.forEach(({ button, tempo, code }, name) => {
        const info = infoOf(name);
        write(tempo, info ? String(Math.round(info.tempo)) : '?');
        write(code, info ? info.code : '');
        button.setAttribute('aria-pressed', String(playing === name));
        button.classList.toggle('is-listed', list.includes(name));
      });
    }

    return { show };
  }

  window.Studio.createSongList = createSongList;
})();
