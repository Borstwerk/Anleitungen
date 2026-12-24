/* Sucht im Wörterbuch: in Überschriften, in den Namen aller Programme und zuletzt in Erklärungen und Themen. */
(() => {
  'use strict';

  const { terms, djPrograms } = window.Studio;

  const EXACT = 4;
  const START = 3;
  const WORD_START = 2;
  const INSIDE = 1;

  /** Groß und klein, Satzzeichen und die Schreibweise von Umlauten (ö, oe, o) sollen beim Tippen egal sein. */
  const simplify = (text) => text.toLowerCase().replaceAll('ß', 'ss').normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/([aou])e/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim();

  function rate(text, query) {
    if (text === query) return EXACT;
    if (text.startsWith(query)) return START;
    if (text.includes(` ${query}`)) return WORD_START;
    return text.includes(query) ? INSIDE : 0;
  }

  /** Alle Wörter, unter denen ein Eintrag zu finden ist. `program` fehlt bei den eigenen Wörtern des Kurses. */
  const index = terms.map((term) => ({
    term,
    about: simplify(`${term.use} ${term.topic.title}`),
    words: [
      { word: term.title }, { word: term.courseName },
      ...term.names.flatMap((name, position) => (name ? [{ word: name, program: djPrograms[position] }] : [])),
    ].map((entry) => ({ ...entry, plain: simplify(entry.word) })),
  }));

  /**
   * @param {string} input
   * @returns {{ term: object, word: string, program?: object }[]} je Eintrag der beste Treffer, der passendste zuerst
   */
  function findTerms(input) {
    const query = simplify(input);
    if (!query) return [];
    return index.map(({ term, about, words }) => {
      const best = words.map((entry) => ({ ...entry, score: rate(entry.plain, query) })).reduce((top, entry) => (entry.score > top.score ? entry : top));
      if (best.score) return { term, ...best };
      return { term, word: term.title, score: about.includes(query) ? INSIDE / 2 : 0 };
    }).filter(({ score }) => score).sort((one, other) => other.score - one.score);
  }

  Object.assign(window.Studio, { findTerms });
})();
