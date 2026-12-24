/* „Wie viele Songs nimmst du mit?“: rechnet aus Länge und Spieldauer, was in die Kiste muss. */
(() => {
  'use strict';

  const { crateSongs } = window.Studio;
  const RESERVE = 0.5; // Faustregel: halb so viele Songs noch einmal dazu

  /** @param {{ length, turn, lengthOut, turnOut, crate, result }} elements */
  function createPacking({ length, turn, lengthOut, turnOut, crate, result }) {
    function show() {
      const [minutes, each] = [Number(length.value), Number(turn.value)];
      const planned = Math.ceil(minutes / each);
      const spare = Math.ceil(planned * RESERVE);
      lengthOut.textContent = `${minutes} Minuten`;
      turnOut.textContent = `${String(each).replace('.', ',')} Minuten`;
      crate.replaceChildren(...Array.from({ length: planned + spare }, (_, index) => {
        const sleeve = document.createElement('i');
        sleeve.style.setProperty('--song', crateSongs[index % crateSongs.length].color);
        sleeve.classList.toggle('is-spare', index >= planned);
        return sleeve;
      }));
      result.textContent = `${planned} Songs für das Set, ${spare} in Reserve. Pack ${planned + spare} ein.`;
    }
    [length, turn].forEach((input) => input.addEventListener('input', show));
    show();
  }

  window.Studio.createPacking = createPacking;
})();
