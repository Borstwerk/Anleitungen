/*
 * Tasten am Rechner, wie die Programme sie ab Werk belegen. Quellen und Grenzen stehen im README.
 * Schreibweise: „mod“ ist Strg oder Cmd, „alt“ ist Alt oder Option. Eine Liste gilt für beide Decks: [links, rechts].
 * Mehrere Tasten stehen mit Leerzeichen getrennt. `text` ersetzt die Taste. Was fehlt, stand nicht in den gelesenen Quellen.
 */
(() => {
  'use strict';

  const actions = [
    { name: 'play', label: 'Start und Pause' },
    { name: 'cue', label: 'Zum Startpunkt' },
    { name: 'sync', label: 'Sync' },
    { name: 'load', label: 'Song laden' },
    { name: 'hotcues', label: 'Hot Cues 1 bis 4' },
    { name: 'loop', label: 'Loop an' },
    { name: 'resize', label: 'Loop halb, doppelt' },
    { name: 'nudge', label: 'Anschieben: langsamer, schneller' },
    { name: 'listen', label: 'Vorhören' },
    { name: 'record', label: 'Aufnahme' },
    { name: 'search', label: 'Suchen' },
    { name: 'undo', label: 'Laden rückgängig' },
  ];

  const shortcuts = {
    virtualdj: {
      keys: {
        play: ['alt+1', 'alt+7'], cue: ['alt+2', 'alt+8'], sync: ['alt+Q', 'alt+U'], load: ['mod+←', 'mod+→'],
        hotcues: ['alt+A alt+S alt+D alt+F', 'alt+J alt+K alt+L alt+;'], loop: ['alt+4', 'alt+0'], resize: ['alt+5 alt+6', 'alt+- alt+='], nudge: ['alt+W alt+E', 'alt+I alt+O'],
        search: { text: 'einfach lostippen' },
      },
      note: 'Die vier Tasten für Hot Cues sind Pads: Sie tun, was auf der gewählten Pad-Seite liegt.',
    },
    djay: {
      keys: {
        play: ['1', '0'], cue: ['Q', 'P'], sync: ['2', '9'], load: ['mod+←', 'mod+→'], hotcues: ['W E R T', 'O I U Y'], loop: ['A', 'L'],
        resize: ['alt+S alt+D', 'alt+J alt+K'], nudge: ['alt+3 alt+4', 'alt+7 alt+8'], record: 'alt+mod+R',
      },
      system: 'mac',
      note: 'Die Liste gilt für djay Pro auf dem Mac. Shift und K zeigt sie im Programm. Ist die Feststelltaste an, sind Tasten ohne Cmd, Option oder Shift abgeschaltet. Einen Hot Cue setzt du mit Option und seiner Taste.',
    },
    rekordbox: {
      keys: {
        play: ['Z', 'N'], cue: ['A', 'H'], sync: ['Q', 'Y'], hotcues: ['1 2 3 4', '6 7 8 9'], loop: ['shift+F', 'shift+L'], resize: ['shift+D shift+G', 'shift+K shift+:'],
        nudge: ['W E', 'U I'], record: 'mod+Return', search: { mac: 'ctrl+F', windows: 'alt+F' }, undo: 'mod+Z',
      },
      note: 'Das ist die Belegung „Performance 1“, sie gilt nur im PERFORMANCE mode. „Performance 2“ legt alles anders. Umstellen kannst du das unter Preferences › Keyboard.',
    },
    serato: {
      keys: {
        play: ['W', 'S'], cue: ['I', 'K'], load: ['shift+←', 'shift+→'], hotcues: ['1 2 3 4', '6 7 8 9'], loop: ['[', "'"], nudge: ['T Y', 'G H'], record: 'mod+N', search: 'mod+F', undo: 'mod+Z',
      },
      note: 'Ist im Setup „Playback keys use shift“ an, brauchen die Tasten zum Abspielen zusätzlich Shift. Alt und 1 bis 5 startet links einen Loop mit fester Länge, Alt und 6 bis 0 rechts.',
    },
    traktor: {
      keys: { load: ['mod+←', 'mod+→'] },
      note: 'Für Traktor fand sich keine offizielle Liste zum Nachlesen. Belegt ist nur das Laden, und das aus dem Handbuch zu Pro 2. Listen auf anderen Seiten widersprechen sich, deshalb fehlt der Rest hier.',
    },
    mixxx: {
      keys: {
        play: ['D', 'L'], cue: ['F', ';'], sync: ['1', '6'], load: ['shift+←', 'shift+→'], hotcues: ['Z X C V', 'M , . /'], loop: ['Q', 'U'], resize: ['W E', 'I O'],
        nudge: ['F3 F4', 'F7 F8'], listen: ['T', 'Y'], search: 'mod+F',
      },
      note: 'Q und U starten einen Loop über vier Schläge. B und N nehmen links und rechts den Bass weg, G und H bewegen den Crossfader.',
    },
  };

  Object.assign(window.Studio, { shortcutActions: actions, shortcuts });
})();
