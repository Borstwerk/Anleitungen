/* Das ganze Wörterbuch als Liste, nach Themen geordnet. Auf Wunsch mit dem Wort eines zweiten Programms daneben. */
(() => {
  'use strict';

  const { terms, termTopics, djPrograms, createChips } = window.Studio;
  const OPEN = 'noch nicht geprüft';

  /**
   * @param {{ groups: HTMLElement, topics: HTMLElement, compare: HTMLSelectElement }} elements
   * @param {(term: object) => void} onPick
   */
  function createTermList({ groups, topics, compare }, onPick) {
    let own = 0;
    let chosen = null; // Thema oder null für alle

    const chips = createChips(topics, [{ label: 'Alles', topic: null }, ...termTopics.map((topic) => ({ label: topic.title, topic }))], ({ topic }) => {
      chosen = topic;
      render();
    });

    function createCell(term, index) {
      const cell = document.createElement('td');
      cell.textContent = term.names[index] ?? OPEN;
      cell.classList.toggle('is-open', !term.names[index]);
      return cell;
    }

    function createRow(term, columns) {
      const row = document.createElement('tr');
      const head = document.createElement('th');
      head.scope = 'row';
      const button = document.createElement('button');
      Object.assign(button, { type: 'button', className: 'text-button', textContent: term.title });
      button.addEventListener('click', () => onPick(term));
      const use = document.createElement('small');
      use.textContent = term.use;
      head.append(button, use);
      row.append(head, ...columns.map((index) => createCell(term, index)));
      return row;
    }

    function createGroup(topic, columns) {
      const group = document.createElement('section');
      group.className = 'term-group';
      group.style.setProperty('--topic', topic.color);
      group.innerHTML = `<h3>${topic.title}</h3><p>Zum Ausprobieren in <a href="../${topic.folder}/index.html">Station ${topic.number}</a></p>
        <table><thead><tr><th scope="col">Funktion</th>${columns.map((index) => `<th scope="col">${djPrograms[index].label}</th>`).join('')}</tr></thead><tbody></tbody></table>`;
      group.querySelector('tbody').append(...terms.filter((term) => term.topic === topic).map((term) => createRow(term, columns)));
      return group;
    }

    function render() {
      const second = djPrograms.findIndex(({ name }) => name === compare.value);
      const columns = second < 0 || second === own ? [own] : [own, second];
      groups.classList.toggle('is-wide', columns.length > 1);
      groups.replaceChildren(...termTopics.filter((topic) => !chosen || topic === chosen).map((topic) => createGroup(topic, columns)));
      chips.forEach(({ chip, topic }) => chip.setAttribute('aria-pressed', String(topic === chosen)));
    }

    compare.append(new Option('nichts', ''), ...djPrograms.map(({ name, label }) => new Option(label, name)));
    compare.addEventListener('change', render);

    return { show(index) { own = index; render(); } };
  }

  window.Studio.createTermList = createTermList;
})();
