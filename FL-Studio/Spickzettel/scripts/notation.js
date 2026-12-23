/* Übersetzt Kürzel zwischen Mac und Windows: welche Tasten gedrückt werden und wie sie heißen. */
(() => {
  'use strict';

  const MODIFIER_ORDER = ['fn', 'cmd', 'option', 'shift'];
  const NAMES = {
    macOS: { cmd: 'Cmd', option: 'Option', shift: 'Shift', fn: 'Fn', delete: 'Delete', return: 'Return', space: 'Leertaste', esc: 'Esc', tab: 'Tab' },
    Windows: {
      cmd: 'Strg', option: 'Alt', shift: 'Shift', fn: 'Fn', delete: 'Rücktaste', return: 'Enter', space: 'Leertaste', esc: 'Esc', tab: 'Tab', insert: 'Einfg', del: 'Entf',
    },
  };
  const SYMBOLS = { cmd: '⌘', option: '⌥', shift: '⇧', return: '↩', delete: '⌫', space: '␣', esc: '⎋', tab: '⇥' };
  const ARROWS = { up: '↑', down: '↓', left: '←', right: '→' };
  /** Auf dem Mac beendet Cmd+Q Programme, deshalb braucht nur er die Option-Taste. */
  const WINDOWS_ONLY = { 'Cmd Option Q': ['cmd'] };
  const WITH_FN = { return: 'insert', delete: 'del' };

  const inOrder = (modifiers) => MODIFIER_ORDER.filter((modifier) => modifiers.includes(modifier));

  function toSystem({ notation, modifiers, choices }, system) {
    if (system !== 'Windows') return { modifiers: inOrder(modifiers), choices };
    const hasFn = modifiers.includes('fn');
    return {
      modifiers: WINDOWS_ONLY[notation] ?? inOrder(modifiers).filter((modifier) => modifier !== 'fn'),
      choices: hasFn ? choices.map(({ range, keys }) => ({ range, keys: keys.map((key) => WITH_FN[key]) })) : choices,
    };
  }

  /** Eindeutiger Name einer Kombination, egal in welcher Reihenfolge gedrückt. Fn vor F-Tasten zählt nicht. */
  function comboName({ modifiers, key }) {
    const isFunctionKey = /^f\d/.test(key);
    return [...inOrder(modifiers).filter((modifier) => !(modifier === 'fn' && isFunctionKey)), key].join('+');
  }

  /** Alle Kombinationen, die ein Kürzel auslösen. Mausgriffe haben keine. */
  function combosOf(shortcut, system) {
    if (shortcut.mouse) return [];
    const { modifiers, choices } = toSystem(shortcut, system);
    return choices.flatMap(({ keys }) => keys.map((key) => ({ modifiers, key })));
  }

  const keyName = (key, system, hasSymbols = false) => (hasSymbols && system === 'macOS' && SYMBOLS[key]) || NAMES[system][key] || ARROWS[key] || key.toUpperCase();
  const cap = (text) => `<kbd>${text}</kbd>`;

  /** Eine gedrückte Kombination als Tastenkappen. */
  const comboHtml = ({ modifiers, key }, system, hasSymbols) => [...modifiers, key].filter(Boolean)
    .map((part) => cap(keyName(part, system, hasSymbols))).join('<i>+</i>');

  /** Ein Eintrag der Liste als Tastenkappen, mit allen Möglichkeiten. */
  function shortcutHtml(shortcut, system, hasSymbols) {
    const { modifiers, choices } = toSystem(shortcut, system);
    const main = shortcut.mouse ?? choices.map(({ range, keys }) => cap(range ?? keyName(keys[0], system, hasSymbols))).join('<i>/</i>');
    return [...modifiers.map((modifier) => cap(keyName(modifier, system, hasSymbols))), main].join('<i>+</i>');
  }

  /** Wonach die Suche ein Kürzel findet: Text, Bereich und beide Schreibweisen. */
  function searchText(shortcut) {
    const spell = (system) => {
      const { modifiers, choices } = toSystem(shortcut, system);
      return [...modifiers, ...choices.flatMap(({ range, keys }) => (range ? [range] : keys))].map((key) => keyName(key, system)).join(' ');
    };
    return simplify([spell('macOS'), spell('Windows'), shortcut.notation, shortcut.mouse ?? '', shortcut.text, shortcut.area.label].join(' | '));
  }

  const simplify = (text) => text.toLowerCase().replaceAll('+', ' ').replace(/\s+/g, ' ').trim();

  window.Studio.notation = { comboName, combosOf, keyName, comboHtml, shortcutHtml, searchText, simplify };
})();
