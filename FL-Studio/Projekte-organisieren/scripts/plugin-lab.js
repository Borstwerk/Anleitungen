/*
 * Was mit einem Plugin geschieht, das nur als Testversion läuft.
 * Im Programm steckt es eingestellt, leer oder auf Werkseinstellung. In der Datei stehen seine Einstellungen oder nicht.
 */
(() => {
  'use strict';

  const START = { slot: 'tuned', file: 'none', isOwned: false, text: 'Du hast den Klang eine Stunde lang eingestellt. Das Plugin ist nur eine Testversion.' };

  const SLOTS = {
    tuned: { knobs: [-70, 40, 110], text: 'spielt, dein Klang' },
    empty: { knobs: null, text: 'leerer Platz' },
    lost: { knobs: null, text: 'leerer Platz, für immer' },
  };
  const FILES = {
    none: { knobs: null, text: 'noch nicht gespeichert' },
    kept: { knobs: [-70, 40, 110], text: 'Einstellungen gemerkt' },
    lost: { knobs: null, text: 'Einstellungen gelöscht' },
  };

  const steps = {
    save(state) {
      if (state.slot === 'tuned') {
        return { ...state, file: 'kept', text: state.isOwned ? 'Gespeichert. Das Plugin gehört dir, jetzt ist alles sicher.' : 'Gespeichert. FL Studio warnt dich und merkt sich die Einstellungen in der Datei.' };
      }
      return { ...state, slot: 'lost', file: 'lost', text: 'Das war der Fehler: Du hast den leeren Platz über deine Einstellungen gespeichert. Da hilft auch Kaufen nicht mehr.' };
    },
    reopen(state) {
      if (state.file === 'none') return { ...START, isOwned: state.isOwned, text: 'Ohne Speichern neu geöffnet, der Klang war weg. Also noch einmal von vorn.' };
      if (state.file === 'lost') return { ...state, text: 'Der Platz bleibt leer. In der Datei steht nichts mehr, was FL Studio laden könnte.' };
      if (state.isOwned) return { ...state, slot: 'tuned', text: 'Da ist er wieder, genau wie du ihn eingestellt hattest.' };
      return { ...state, slot: 'empty', text: 'Der Platz ist leer, aber die Datei weiß noch alles. Jetzt bloß nicht speichern.' };
    },
    buy(state) {
      return { ...state, isOwned: true, text: state.slot === 'empty' ? 'Gekauft. Öffne das Projekt jetzt neu, ohne vorher zu speichern.' : 'Gekauft und freigeschaltet.' };
    },
  };

  /** Drei Drehknöpfe oder ein leerer Rahmen. */
  const drawPlugin = (knobs) => (knobs
    ? `<span class="plugin">${knobs.map((angle) => `<i style="rotate:${angle}deg"></i>`).join('')}</span>`
    : '<span class="plugin is-empty"></span>');

  function createPluginLab() {
    const element = (id) => document.getElementById(id);
    const buttons = [...document.querySelectorAll('[data-plugin-step]')];
    let state = START;

    function render() {
      element('plugin-slot').innerHTML = `${drawPlugin(SLOTS[state.slot].knobs)}<b>${SLOTS[state.slot].text}</b>`;
      element('plugin-file').innerHTML = `${drawPlugin(FILES[state.file].knobs)}<b>${FILES[state.file].text}</b>`;
      element('plugin-text').textContent = state.text;
      buttons.forEach((button) => {
        const { pluginStep } = button.dataset;
        // Was nach dem Kauf beim Speichern eines leeren Platzes geschieht, sagt das Handbuch nicht.
        button.disabled = (pluginStep === 'buy' && state.isOwned) || (pluginStep === 'save' && state.isOwned && state.slot === 'empty');
      });
    }

    function apply(next) {
      state = next;
      render();
    }

    buttons.forEach((button) => button.addEventListener('click', () => apply(steps[button.dataset.pluginStep](state))));
    element('plugin-restart').addEventListener('click', () => apply(START));
    render();
  }

  window.Studio.createPluginLab = createPluginLab;
})();
