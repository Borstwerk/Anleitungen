/*
 * Die 16 Tasten als echte HTML-Knöpfe. In der flachen Ansicht sind sie die sichtbare Maschine,
 * in der 3D-Ansicht bleiben sie für Tastatur und Screenreader erreichbar.
 */
(() => {
  'use strict';

  const { groups, keys } = window.Studio;

  function createKeypad(container, { onStation, onFocus }) {
    const buttons = keys.map((key, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pad';
      button.style.setProperty('--pad', groups[key.group].color);
      button.innerHTML = `<b>${index < 15 ? index + 1 : '?'}</b><span>${key.keyLabel}</span>`;
      button.addEventListener('click', () => onStation(index));
      button.addEventListener('focus', () => onFocus(button.matches(':focus-visible') ? index : null));
      button.addEventListener('blur', () => onFocus(null));
      return button;
    });
    container.append(...buttons);

    function setStations(states, selected) {
      states.forEach(({ isOn, isDone }, index) => {
        const button = buttons[index];
        button.classList.toggle('is-off', !isOn);
        button.classList.toggle('is-done', isDone);
        button.setAttribute('aria-pressed', String(index === selected));
        button.setAttribute('aria-label', `${index < 15 ? `Station ${index + 1}: ` : ''}${keys[index].title}${isDone ? ', erledigt' : ''}`);
      });
    }

    function hit(index, velocity) {
      buttons[index].animate(
        [{ filter: `brightness(${1 + 0.35 * velocity})` }, { filter: 'brightness(1)' }],
        { duration: 260, easing: 'ease-out' },
      );
    }

    return { setStations, hit };
  }

  window.Studio.createKeypad = createKeypad;
})();
