/* Labor zum Tauschen: Drums, Noten, Klänge und Tempo dürfen aus verschiedenen Bausätzen stammen. */
(() => {
  'use strict';

  const { kits } = window.Studio;

  const ROLES = {
    drums: { label: 'Drums', about: 'Muster und Rolls' },
    notes: { label: 'Noten', about: 'Akkorde, Bass und Melodie' },
    sounds: { label: 'Klang', about: 'Instrumente, Sidechain, Vinyl' },
    feel: { label: 'Tempo', about: 'BPM, Swing und Humanize' },
  };
  const START = { drums: 'trap', notes: 'lofi', sounds: 'lofi', feel: 'trap' };

  /** @param {(sources: object) => void} onChange */
  function createSwapLab(container, { onChange }) {
    let sources = { ...START };

    container.append(...Object.entries(ROLES).map(([role, { label, about }]) => {
      const row = document.createElement('fieldset');
      const legend = document.createElement('legend');
      const name = document.createElement('b');
      name.textContent = label;
      legend.append(name, ` ${about}`);
      const choices = document.createElement('div');
      choices.className = 'swap-choices';
      choices.append(...Object.entries(kits).map(([kitName, kit]) => {
        const choice = document.createElement('label');
        choice.dataset.kitName = kitName;
        const input = Object.assign(document.createElement('input'), { type: 'radio', name: `swap-${role}`, value: kitName });
        input.addEventListener('change', () => change({ [role]: kitName }));
        const text = document.createElement('span');
        text.textContent = role === 'feel' ? `${kit.name}, ${kit.tempo} BPM` : kit.name;
        choice.append(input, text);
        return choice;
      }));
      row.append(legend, choices);
      return row;
    }));

    function change(changes) {
      sources = { ...sources, ...changes };
      render();
      onChange(sources);
    }

    function render() {
      Object.entries(sources).forEach(([role, kitName]) => {
        container.querySelector(`[name=swap-${role}][value=${kitName}]`).checked = true;
      });
    }

    /** Würfelt, bis sich etwas ändert und nicht alles aus demselben Bausatz kommt. */
    function roll() {
      const names = Object.keys(kits);
      const pick = () => names[Math.floor(Math.random() * names.length)];
      let next;
      do next = Object.fromEntries(Object.keys(ROLES).map((role) => [role, pick()]));
      while (new Set(Object.values(next)).size === 1 || JSON.stringify(next) === JSON.stringify(sources));
      change(next);
    }

    function describe() {
      const { drums, notes, sounds, feel } = sources;
      if (new Set(Object.values(sources)).size === 1) return `Reiner ${kits[drums].name}-Bausatz`;
      return `${kits[drums].name}-Drums, ${kits[notes].name}-Noten, ${kits[sounds].name}-Klang bei ${kits[feel].tempo} BPM`;
    }

    render();
    return { roll, describe, get sources() { return sources; } };
  }

  window.Studio.createSwapLab = createSwapLab;
})();
