/* Koffer und Adressen als Zeichnung. Jedes Stück ist ein Knopf und rutscht beim Einpacken nach rechts in den Koffer. */
(() => {
  'use strict';

  const { items, arrive, findTrip, HOME_SIGN } = window.Studio.luggage;

  /** @param {(name: string) => void} onItem */
  function createFlatCase(container, onItem) {
    const sign = document.createElement('p');
    sign.className = 'flat-sign';
    const project = document.createElement('p');
    project.className = 'flat-project';
    project.innerHTML = '<b>Projektdatei</b> immer dabei';
    const tokens = items.map(({ name, label, address, color, isFixed }) => {
      const row = document.createElement('div');
      row.className = 'flat-row';
      row.innerHTML = `<span class="flat-address">${address}</span>`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'flat-token';
      button.style.setProperty('--item', color);
      button.innerHTML = `<b>${label}</b><span></span>`;
      button.addEventListener('click', () => onItem(name));
      row.append(button);
      return { name, isFixed, row, button, status: button.lastChild };
    });
    container.append(sign, project, ...tokens.map(({ row }) => row));

    function statusOf({ name, isFixed }, travel, { alive, isLocked }) {
      const isPacked = travel.packed.includes(name);
      if (isLocked) return isPacked ? 'eingeschlossen' : 'liegt noch da';
      if (!alive.has(name)) return 'fehlt';
      if (isPacked) return 'im Koffer';
      return isFixed ? 'nicht einpackbar' : 'nicht eingepackt';
    }

    return {
      show(travel) {
        const arrival = arrive(travel);
        sign.textContent = findTrip(travel.trip)?.sign ?? HOME_SIGN;
        container.classList.toggle('is-locked', arrival.isLocked);
        tokens.forEach((token) => {
          const { name, button, status } = token;
          button.setAttribute('aria-pressed', String(travel.packed.includes(name)));
          button.classList.toggle('is-missing', !arrival.isLocked && !arrival.alive.has(name));
          status.textContent = statusOf(token, travel, arrival);
        });
      },
      showStep(sounds) {
        tokens.forEach(({ name, button }) => button.classList.toggle('is-current', sounds.some(({ item }) => item === name)));
      },
    };
  }

  window.Studio.createFlatCase = createFlatCase;
})();
