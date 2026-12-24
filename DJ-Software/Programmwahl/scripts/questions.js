/* Die fünf Fragen und ihre Antworten. `isMultiple`: mehrere oder keine Antwort sind erlaubt. */
(() => {
  'use strict';

  const questions = [
    { id: 'system', title: 'Worauf soll es laufen?', hint: 'Bei älteren Rechnern zählt auch die Version. Die steht weiter unten in der Tabelle.', answers: [
      { value: 'windows', label: 'Windows' }, { value: 'mac', label: 'Mac' }, { value: 'ios', label: 'iPhone, iPad' }, { value: 'android', label: 'Android' }, { value: 'linux', label: 'Linux' },
    ] },
    { id: 'control', title: 'Womit steuerst du?', hint: 'Zum Lernen reicht die Maus. Ein Controller macht mehr Spaß, ist aber nicht überall kostenlos dabei.', answers: [
      { value: 'mouse', label: 'Maus, Tastatur, Finger' }, { value: 'controller', label: 'DJ-Controller' },
    ] },
    { id: 'music', title: 'Woher kommt deine Musik?', hint: 'Zum Streamen brauchst du meist zusätzlich ein Abo beim Dienst.', answers: [
      { value: 'files', label: 'Eigene Dateien' }, { value: 'spotify', label: 'Spotify' }, { value: 'apple', label: 'Apple Music' }, { value: 'tidal', label: 'Tidal' },
      { value: 'soundcloud', label: 'SoundCloud' }, { value: 'beatport', label: 'Beatport' }, { value: 'deezer', label: 'Deezer' },
    ] },
    { id: 'wants', title: 'Was muss es können?', hint: 'Beides, eins davon oder nichts.', isMultiple: true, answers: [
      { value: 'record', label: 'Mein Set aufnehmen' }, { value: 'stems', label: 'Gesang und Musik trennen' },
    ] },
    { id: 'budget', title: 'Was darf es kosten?', hint: 'Zum Anfangen musst du nichts bezahlen.', answers: [
      { value: 'free', label: 'Nichts' }, { value: 'once', label: 'Einmal zahlen' }, { value: 'any', label: 'Auch ein Abo' },
    ] },
  ];

  const DEFAULTS = { system: 'windows', control: 'mouse', music: 'files', wants: [], budget: 'free' };

  /** Prüft gespeicherte Antworten. Unbekannte Werte fallen auf den Anfang zurück. */
  function cleanAnswers(saved = {}) {
    return Object.fromEntries(questions.map(({ id, answers, isMultiple }) => {
      const known = answers.map(({ value }) => value);
      if (isMultiple) return [id, Array.isArray(saved[id]) ? known.filter((value) => saved[id].includes(value)) : DEFAULTS[id]];
      return [id, known.includes(saved[id]) ? saved[id] : DEFAULTS[id]];
    }));
  }

  const answerLabel = (id, value) => questions.find((question) => question.id === id).answers.find((answer) => answer.value === value).label;

  Object.assign(window.Studio, { questions, cleanAnswers, answerLabel });
})();
