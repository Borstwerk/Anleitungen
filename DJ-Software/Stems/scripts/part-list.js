/* Die acht Teile als Tasten, geordnet wie auf dem Turm: der Gesang oben, das Schlagzeug unten. */
(() => {
  'use strict';

  const { stemParts } = window.Studio;
  const { kinds, songs, idOf } = stemParts;

  /** @param {(id: string) => void} onPart */
  function createPartList(container, onPart) {
    const columns = songs.map(({ side, title, code }) => {
      const column = document.createElement('div');
      column.className = `part-column is-${side}`;
      column.setAttribute('role', 'group');
      column.setAttribute('aria-label', title);
      column.innerHTML = '<h3></h3>';
      column.firstChild.append(title, Object.assign(document.createElement('small'), { textContent: code }));
      const buttons = [...kinds].reverse().map(({ kind, label }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'part-key';
        button.innerHTML = '<span></span><i></i>';
        button.firstChild.textContent = label;
        const id = idOf(side, kind);
        button.addEventListener('click', () => onPart(id));
        column.append(button);
        return { id, kind, button, meter: button.lastChild };
      });
      container.append(column);
      return { side, column, buttons };
    });

    /** @param {object} view wie beim 3D-Gerät */
    function show({ parts, isSounding, levelOf, waiting, hasB }) {
      columns.forEach(({ side, column, buttons }) => {
        column.classList.toggle('is-asleep', side === 'b' && !hasB);
        buttons.forEach(({ id, kind, button, meter }) => {
          const isOn = parts.has(id);
          button.setAttribute('aria-pressed', String(isOn));
          button.classList.toggle('is-waiting', waiting === kind);
          meter.style.scale = `${isSounding && isOn ? levelOf(id).toFixed(2) : 0} 1`;
        });
      });
    }

    return { show };
  }

  window.Studio.createPartList = createPartList;
})();
