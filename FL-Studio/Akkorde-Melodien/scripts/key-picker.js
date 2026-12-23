/* Wahl der Tonart: Grundton als Liste, Dur oder Moll als Schalter. Steht zweimal auf der Seite. */
(() => {
  'use strict';

  const { harmony } = window.Studio;
  const MODES = { major: 'Dur', minor: 'Moll' };
  let instances = 0;

  /** @param {(choice: { root: number, mode: string }) => void} onChange */
  function createKeyPicker(container, onChange) {
    const groupName = `key-mode-${instances++}`;
    container.innerHTML = `
      <label class="field">Tonart <select></select></label>
      <fieldset class="switch">
        <legend class="visually-hidden">Dur oder Moll</legend>
        ${Object.entries(MODES).map(([mode, name]) => (
          `<label><input type="radio" name="${groupName}" value="${mode}"><span>${name}</span></label>`)).join('')}
      </fieldset>`;
    const select = container.querySelector('select');
    const radios = [...container.querySelectorAll('input')];
    const report = () => onChange({ root: Number(select.value), mode: radios.find((radio) => radio.checked).value });
    [select, ...radios].forEach((input) => input.addEventListener('change', report));

    function setKey({ root, mode }) {
      select.replaceChildren(...harmony.rootNames(mode).map((name, index) => new Option(name, index)));
      select.value = root;
      radios.forEach((radio) => { radio.checked = radio.value === mode; });
    }

    return { setKey };
  }

  window.Studio.createKeyPicker = createKeyPicker;
})();
