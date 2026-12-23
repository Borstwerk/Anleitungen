/*
 * Die Tasten von Mac und Windows-PC, deutsche Belegung. Jede Reihe ist 15 Einheiten breit.
 * Tasten heißen nach ihrer Aufgabe, nicht nach dem Aufdruck: `cmd` ist auf dem PC die Strg-Taste.
 */
(() => {
  'use strict';

  const letters = (text) => [...text].map((letter) => [letter.toLowerCase(), letter]);
  const functionKeys = Array.from({ length: 12 }, (_, index) => [`f${index + 1}`, `F${index + 1}`]);

  /** Reihen von oben nach unten, je Taste: Name, Aufdruck, Breite. */
  const middle = (backspace, enter) => [
    [['^', '^'], ...letters('1234567890'), ['ß', 'ß'], ['´', '´'], ['delete', backspace, 2]],
    [['tab', 'tab', 1.5], ...letters('QWERTZUIOPÜ'), ['+', '+'], ['#', '#', 1.5]],
    [['caps', '⇪', 1.75], ...letters('ASDFGHJKLÖÄ'), ['return', enter, 2.25]],
    [['shift', 'shift', 2.25], ...letters('YXCVBNM'), [',', ','], ['.', '.'], ['-', '-'], ['shift', 'shift', 2.75]],
  ];
  /** Hoch und runter teilen sich einen Platz. */
  const arrows = [['left', '←'], ['up', '↑', 0], ['down', '↓'], ['right', '→']];

  const rows = {
    macOS: [
      [['esc', 'esc', 1.5], ...functionKeys, ['power', '', 1.5]],
      ...middle('⌫', 'return'),
      [['fn', 'fn'], ['ctrl', 'ctrl'], ['option', 'option', 1.25], ['cmd', 'cmd', 1.5], ['space', '', 5], ['cmd', 'cmd', 1.25], ['option', 'option'], ...arrows],
    ],
    Windows: [
      [['esc', 'Esc'], ...functionKeys, ['insert', 'Einfg'], ['del', 'Entf']],
      ...middle('⟵', 'Enter'),
      [['cmd', 'Strg', 1.25], ['fn', 'Fn'], ['win', 'Win'], ['option', 'Alt', 1.25], ['space', '', 5], ['altgr', 'AltGr', 1.25], ['cmd', 'Strg', 1.25], ...arrows],
    ],
  };

  const COLUMNS = 15;
  const ROWS = 6;
  const MODIFIERS = ['fn', 'cmd', 'option', 'shift'];

  function place(row, rowIndex) {
    let x = 0;
    return row.map(([id, label, width = 1]) => {
      const isHalf = id === 'up' || id === 'down';
      const key = { id, label, x, y: rowIndex + (id === 'down' ? 0.5 : 0), width: width || 1, height: isHalf ? 0.5 : 1, isModifier: MODIFIERS.includes(id) };
      x += width;
      return key;
    });
  }

  /** Tasten mit linker oberer Ecke und Größe in Einheiten. */
  const layouts = Object.fromEntries(Object.entries(rows).map(([system, list]) => [system, list.flatMap(place)]));

  window.Studio.keyLayouts = { layouts, COLUMNS, ROWS, MODIFIERS };
})();
