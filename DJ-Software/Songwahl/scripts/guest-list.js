/* Dieselben zwölf Songs als Liste, nach der Uhr geordnet. Für Tastatur, Touch und die flache Ansicht. */
(() => {
  'use strict';

  const { crateSongs, keyClock } = window.Studio;

  const inOrder = [...crateSongs].sort((a, b) => {
    const [first, second] = [a, b].map(({ code }) => keyClock.parse(code));
    return first.hour - second.hour || first.ring.localeCompare(second.ring);
  });
  const write = (element, text) => { if (element.textContent !== text) element.textContent = text; };

  /** @param {(name: string) => void} onChoose */
  function createGuestList(container, onChoose) {
    const rows = inOrder.map(({ name, title, tempo, code, color }) => {
      const row = document.createElement('li');
      row.innerHTML = '<button type="button" class="song"><i></i><span></span><b></b><small></small></button>';
      const [button] = row.children;
      const [mark, label, tempoText, codeText] = button.children;
      mark.style.background = color;
      label.textContent = title;
      button.addEventListener('click', () => onChoose(name));
      container.append(row);
      return { name, code, tempo, button, tempoText, codeText };
    });

    /** @param {object} view wie beim 3D-Gerät */
    function show({ a, b, chain, isArranged, hasTempo, friends }) {
      rows.forEach(({ name, code, tempo, button, tempoText, codeText }) => {
        write(tempoText, hasTempo ? String(tempo) : '');
        write(codeText, isArranged ? code : '');
        button.setAttribute('aria-pressed', String(name === a || name === b || chain.includes(name)));
        button.classList.toggle('is-friend', friends.has(code));
      });
    }

    return { show };
  }

  window.Studio.createGuestList = createGuestList;
})();
