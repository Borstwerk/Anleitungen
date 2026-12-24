/* Die Tabelle „Ohne Controller“: Tasten des gewählten Programms, für Mac oder Windows geschrieben. */
(() => {
  'use strict';

  const { shortcutActions, shortcuts } = window.Studio;

  const MODIFIERS = {
    mac: { mod: 'Cmd', alt: 'Option', shift: 'Shift', ctrl: 'Ctrl' },
    windows: { mod: 'Strg', alt: 'Alt', shift: 'Shift', ctrl: 'Strg' },
  };
  const OPEN = '<span class="is-open">nicht gefunden</span>';

  const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const chordHtml = (chord, system) => `<span class="chord">${chord.split('+').map((key) => `<kbd>${MODIFIERS[system][key] ?? escape(key)}</kbd>`).join('')}</span>`;
  const keysHtml = (keys, system) => keys.split(' ').map((chord) => chordHtml(chord, system)).join(' ');

  function cellsHtml(keys, system) {
    if (!keys) return `<td colspan="2">${OPEN}</td>`;
    if (Array.isArray(keys)) return keys.map((side) => `<td>${keysHtml(side, system)}</td>`).join('');
    if (keys.text) return `<td colspan="2">${keys.text}</td>`;
    return `<td colspan="2">${keysHtml(typeof keys === 'string' ? keys : keys[system], system)}</td>`;
  }

  /** @param {{ body: HTMLElement, note: HTMLElement }} elements */
  function createKeyTable({ body, note }) {
    return {
      /** @param {'mac' | 'windows'} system */
      show(program, system) {
        const { keys, note: text, system: only } = shortcuts[program.name];
        body.innerHTML = shortcutActions.map(({ name, label }) => `<tr><th scope="row">${label}</th>${cellsHtml(keys[name], only ?? system)}</tr>`).join('');
        note.textContent = text;
      },
    };
  }

  window.Studio.createKeyTable = createKeyTable;
})();
