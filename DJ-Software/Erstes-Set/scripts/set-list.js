/* Die Setliste: je Song ein Balken mit Intro, Hauptteil und Outro. Eine Marke zeigt, wo sich der Wechsel lohnt. */
(() => {
  'use strict';

  const { crateSongs, songForm } = window.Studio;
  const { SECTIONS, OUTRO, END } = songForm;

  const percent = (beat) => `${(beat / END) * 100}%`;

  /**
   * @param {HTMLElement} container
   * @param {(names: string[]) => void} onChoose nach einer eigenen Auswahl
   */
  function createSetList(container, onChoose) {
    let rows = [];
    let shown = '';

    function build(songs, hasChoice) {
      container.replaceChildren();
      rows = songs.map((song, index) => {
        const row = document.createElement('li');
        row.style.setProperty('--song', song.color);
        row.innerHTML = `<b></b><small>${song.code} · ${song.tempo}</small><div class="song-bar">${SECTIONS
          .map(({ name, from, to }) => `<i class="is-${name}" style="left:${percent(from)};width:${percent(to - from)}"></i>`).join('')}<u style="left:${percent(OUTRO)}"></u><s></s></div>`;
        const [name] = row.children;
        if (hasChoice) name.append(createChoice(songs, index));
        else name.textContent = song.title;
        container.append(row);
        return { row, head: row.querySelector('s') };
      });
    }

    function createChoice(songs, index) {
      const select = document.createElement('select');
      select.setAttribute('aria-label', `Song ${index + 1}`);
      select.append(...crateSongs.map(({ name, title }) => new Option(title, name)));
      select.value = songs[index].name;
      select.addEventListener('change', () => onChoose([...container.querySelectorAll('select')].map(({ value }) => value)));
      return select;
    }

    /** @param {{ songs, hasChoice, index, beat, isHeld, isWaiting }} state `index` ist der laufende Song, -1 heißt keiner */
    function show({ songs, hasChoice, index, beat, isHeld, isWaiting }) {
      const label = `${hasChoice}/${songs.map(({ name }) => name).join()}`;
      if (label !== shown) {
        shown = label;
        build(songs, hasChoice);
      }
      rows.forEach(({ row, head }, position) => {
        row.classList.toggle('is-current', position === index);
        row.classList.toggle('is-over', position < index);
        row.classList.toggle('is-next', isWaiting && position === index + 1);
        if (position !== index) return;
        // Im Loop kreist der Zeiger im Outro.
        const place = isHeld && beat >= OUTRO ? OUTRO + ((beat - OUTRO) % (END - OUTRO)) : Math.min(beat, END);
        head.style.left = percent(place);
      });
    }
    return { show };
  }

  window.Studio.createSetList = createSetList;
})();
