/* Die zwölf Töne im Kreis, C steht oben. Für die flache Ansicht des Tresors und die Suche nach der Tonart. */
(() => {
  'use strict';

  const { NOTES, sungNotes } = window.Studio.remixRules;
  const ROOT_NOTE = 9; // Grundton des Gesangs, sein Bolzen ist hervorgehoben

  /**
   * @param {HTMLElement} container
   * @param {(note: number) => void} [onPress] macht aus den Tönen Knöpfe
   * @returns {{ ring: HTMLElement, gates: HTMLElement[], center: HTMLElement }}
   */
  function createNoteRing(container, onPress) {
    const ring = document.createElement('div');
    ring.className = 'note-ring';
    const gates = NOTES.map((name, note) => {
      const gate = document.createElement(onPress ? 'button' : 'span');
      gate.className = 'gate';
      gate.style.setProperty('--at', note);
      gate.textContent = name;
      if (onPress) {
        gate.type = 'button';
        gate.addEventListener('click', () => onPress(note));
      }
      ring.append(gate);
      return gate;
    });
    const center = document.createElement('p');
    center.className = 'ring-center';
    ring.append(center);
    container.append(ring);
    return { ring, gates, center };
  }

  /** Flacher Tresor: Das Rad dreht sich um die Halbtöne, die der Gesang verschoben ist. */
  function createFlatSafe(container) {
    const { ring, gates, center } = createNoteRing(container);
    const wheel = document.createElement('div');
    wheel.className = 'ring-wheel';
    const bolts = sungNotes.map((note) => {
      const bolt = document.createElement('i');
      bolt.style.setProperty('--at', note);
      bolt.classList.toggle('is-root', note === ROOT_NOTE);
      wheel.append(bolt);
      return bolt;
    });
    ring.prepend(wheel);
    ring.setAttribute('aria-hidden', 'true'); // Das Ergebnis steht als Satz daneben.

    return {
      show({ scale, shift, bolts: states, isOpen }) {
        gates.forEach((gate, note) => gate.classList.toggle('is-open', scale.includes(note)));
        states.forEach(({ isBlocked }, index) => bolts[index].classList.toggle('is-blocked', isBlocked));
        wheel.style.setProperty('--shift', shift);
        ring.classList.toggle('is-unlocked', isOpen);
        center.textContent = isOpen ? 'offen' : 'zu';
      },
    };
  }

  Object.assign(window.Studio, { createNoteRing, createFlatSafe });
})();
