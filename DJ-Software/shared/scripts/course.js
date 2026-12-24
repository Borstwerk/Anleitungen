/* Der Kurs: neun Stationen, Häkchen für Übungen und die Übersicht am Ende jeder Seite. Jede Station ist eine Rille auf der Kursplatte. */
(() => {
  'use strict';

  const { storage, createRecordDisc } = window.Studio;
  const PROGRESS_KEY = 'dj-lernstand-v1'; // { done: { Ordner: true }, checks: { Ordner: { Übung: true } } }

  /**
   * `state`: 'ready' ist fertig, 'planned' gibt es noch nicht. `color` ist die Seitenfarbe der Station und die Farbe ihrer Rille.
   * `desk`: das Teil am Pult, das zur Station gehört. `part` heißt wie in desk.js, `why` steht am Wegweiser.
   */
  const stations = [
    { folder: 'Pult', title: 'Das Pult kennenlernen', state: 'ready', color: '#58b5ab', lesson: 'Ein leeres Pult baut sich Teil für Teil auf. Du startest den ersten Song und lernst jeden Regler kennen.' },
    { folder: 'Musik', title: 'Musik einsortieren', state: 'ready', color: '#b9a3dc', lesson: 'Zwölf Songs ohne Zettel: analysieren, sortieren und in eine Liste legen, bevor der Gast ungeduldig wird.',
      desk: { part: 'screen', label: 'Bildschirm', why: 'Der Bildschirm zeigt nur, was du geladen hast. Den nächsten Song findest du schnell, wenn deine Sammlung vorher sortiert ist.' } },
    { folder: 'Tempo', title: 'Zwei Songs, ein Tempo', state: 'ready', color: '#8ec3dd', lesson: 'Tempo angleichen, anschieben und auf der Eins starten, bis zwei Songs im Gleichschritt laufen.',
      desk: { part: 'b.pitch', label: 'Tempo-Schieber', why: 'Mit dem Schieber ganz außen machst du zwei Songs gleich schnell. Warum das allein nicht reicht, zeigen dir zwei Läufer.' } },
    { folder: 'Uebergang', title: 'Der erste Übergang', state: 'ready', color: '#b7cf86', lesson: 'Vorhören, den Bass tauschen, ausblenden. Alle Gäste steigen um, und niemand hört auf zu tanzen.',
      desk: { part: 'cross', label: 'Crossfader', why: 'Der Crossfader führt von einem Song zum anderen. Wann du ihn bewegst und was der Bass dabei macht, übst du hier.' } },
    { folder: 'Cues-Loops', title: 'Cues und Loops', state: 'ready', color: '#ee9f83', lesson: 'Fahnen in den Song stecken, zu ihnen springen und so lange im Kreis laufen, wie du willst.',
      desk: { part: 'a.loop', label: 'Loop-Taste', why: 'Die Loop-Taste hält eine Stelle fest. Sie kann viel mehr als vier Schläge wiederholen, und Hot Cues kommen dazu.' } },
    { folder: 'Effekte', title: 'Effekte', state: 'ready', color: '#ee8a45', lesson: 'Echo, Hall, Filter, Roll und fünf weitere Effekte: was sie tun und wann sie einen Song gut verabschieden.',
      desk: { part: 'b.echo', label: 'Effekt-Tasten', why: 'Neun Tasten, neun Effekte. Hier siehst und hörst du jeden einzeln und lernst, wann er passt.' } },
    { folder: 'Songwahl', title: 'Welche Songs zusammenpassen', state: 'ready', color: '#f0a3b8', lesson: 'Zwölf Songs suchen Tanzpartner. Tonart, Tempo und Energie verraten dir, wer wen mag.',
      desk: { part: 'b.platter', label: 'Platte auf Deck B', why: 'Auf dem zweiten Deck liegt immer der nächste Song. Welcher das sein darf, sagen dir Tonart, Tempo und Energie.' } },
    { folder: 'Stems', title: 'Stems', state: 'ready', color: '#d9c59a', lesson: 'Ein Song als Steckturm: Kopf ab, fremder Kopf drauf. Gesang, Musik, Bass und Schlagzeug einzeln regeln.',
      desk: { part: 'a.mid', label: 'Klangknöpfe', why: 'Die Klangknöpfe trennen nur grob nach hoch und tief. Stems nehmen den Song sauber auseinander, zum Beispiel die Stimme allein.' } },
    { folder: 'Erstes-Set', title: 'Dein erstes Set', state: 'ready', color: '#e2574c', lesson: 'Vier Songs, drei Wechsel, ein Band. Du nimmst dein erstes Set auf und darfst es behalten.',
      desk: { part: 'a.play', label: 'Start-Taste', why: 'Einmal auf Start, und dann hört die Musik bis zum Schluss nicht mehr auf. Hier kommt alles zusammen.' } },
  ];

  const read = (field) => ({ ...storage.read(PROGRESS_KEY)[field] });
  const isDone = (folder) => Boolean(read('done')[folder]);
  const setDone = (folder, value) => storage.write(PROGRESS_KEY, { done: { ...read('done'), [folder]: value } });
  const doneList = () => stations.map(({ folder }) => isDone(folder));
  const recordUrl = (folder) => `../Start/index.html${folder ? `#${folder}` : ''}`;

  /**
   * Schreibt die Übersicht in #path: links die Kursplatte, rechts die Stationen, darunter Pult, Spickzettel und Casting.
   * @param {string} [current] Ordner der Station, fehlt auf Seiten außerhalb der Reihe
   */
  function createPath(current) {
    const path = document.getElementById('path');
    const index = stations.findIndex(({ folder }) => folder === current);
    const disc = createRecordDisc(stations);
    const link = document.createElement('a');
    link.className = 'path-record';
    link.href = recordUrl(current);
    const caption = document.createElement('span');
    link.append(disc.svg, caption);

    const list = document.createElement('ol');
    const marks = stations.map(({ folder, title, state }, position) => {
      const row = document.createElement('li');
      const mark = document.createElement('b');
      const text = document.createElement('span');
      const name = document.createElement(state === 'planned' || folder === current ? 'span' : 'a');
      name.textContent = title;
      if (name.localName === 'a') name.href = `../${folder}/index.html`;
      if (folder === current) name.setAttribute('aria-current', 'page');
      text.append(name);
      if (state === 'planned') text.insertAdjacentHTML('beforeend', '<small>kommt noch</small>');
      row.append(mark, text);
      list.append(row);
      return { folder, mark, number: position + 1 };
    });
    path.append(link, list);
    const desk = stations[index]?.desk;
    if (desk) path.insertAdjacentHTML('beforeend', `<p class="path-more"><a href="../Pult/index.html#${current}">Am Pult ansehen</a> Das Teil zu dieser Station: ${desk.label}.</p>`);
    if (current) path.insertAdjacentHTML('beforeend', '<p class="path-more"><a href="../Spickzettel/index.html">Spickzettel</a> Wie heißt das in deinem Programm? Alle Namen und Tasten auf einer Seite.</p><p class="path-more"><a href="../Programmwahl/index.html">Casting</a> Noch kein Programm? Fünf Fragen helfen beim Aussuchen.</p>');

    return () => {
      const done = doneList();
      disc.update({ done, current: index });
      caption.textContent = done[index] ? `Rille ${index + 1} ist gepresst. Auf der Platte anhören` : 'Zur Platte';
      marks.forEach(({ mark, number }) => {
        mark.textContent = done[number - 1] ? '✓' : number;
        if (done[number - 1]) mark.setAttribute('aria-label', `Station ${number}, geschafft`);
        else mark.removeAttribute('aria-label');
      });
    };
  }

  function setupExercises(folder) {
    const boxes = [...document.querySelectorAll('#exercises input')];
    const checks = { ...read('checks')[folder] };

    function renderCount() {
      const count = boxes.filter((box) => box.checked).length;
      document.getElementById('exercise-count').textContent = count === boxes.length ? 'Alle geschafft.' : `${count} von ${boxes.length} erledigt`;
    }

    boxes.forEach((box) => {
      box.checked = Boolean(checks[box.name]);
      box.addEventListener('change', () => {
        checks[box.name] = box.checked;
        storage.write(PROGRESS_KEY, { checks: { ...read('checks'), [folder]: checks } });
        renderCount();
      });
    });
    renderCount();
  }

  function setupCourse({ folder }) {
    const renderPath = createPath(folder);
    const done = document.getElementById('station-done');
    const render = () => {
      done.checked = isDone(folder);
      renderPath();
    };
    setupExercises(folder);
    done.addEventListener('change', () => {
      setDone(folder, done.checked);
      renderPath();
    });
    // Wer über „Zurück“ kommt, hat das Häkchen vielleicht auf der Startseite geändert.
    window.addEventListener('pageshow', render);
    render();
  }

  /** Nur die Übersicht, für Seiten ohne Übungen. */
  function showPath() {
    const render = createPath();
    window.addEventListener('pageshow', render);
    render();
  }

  Object.assign(window.Studio, { setupCourse, showPath, course: { stations, isDone, setDone, doneList } });
})();
