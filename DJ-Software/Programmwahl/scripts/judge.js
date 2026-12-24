/*
 * Entscheidet, welche Programme zu den Antworten passen. Es gibt keine Punkte: Ein Programm passt, passt nicht
 * oder ist unsicher, weil die Quellen dazu nichts sagen. Von mehreren passenden Ausgaben zählt die günstigste.
 */
(() => {
  'use strict';

  const { offers, answerLabel, questions, djPrograms } = window.Studio;
  const SYSTEM_NAMES = { windows: 'Windows', mac: 'den Mac', ios: 'iPhone und iPad', android: 'Android', linux: 'Linux' };

  /** Übersetzt einen Wert aus offers.js in eine Bemerkung. `true` braucht keine. */
  function remarkOn(value, { no, unknown }) {
    if (value === true) return [];
    if (value === false) return [{ level: 'no', text: no }];
    if (value === null) return [{ level: 'maybe', text: unknown }];
    return [{ level: 'yes', text: value }];
  }

  function checkSystem(program, edition, { system }) {
    const minimum = (edition.systems ?? program.systems)[system];
    if (minimum) return [];
    return remarkOn(minimum === null ? null : false, {
      no: `Für ${SYSTEM_NAMES[system]} nennt der Hersteller keine Fassung.`,
      unknown: 'Es gibt eine App fürs Handy. Was sie kann, ist noch nicht geprüft.',
    });
  }

  function checkControl(edition, { control }) {
    if (control === 'controller') return remarkOn(edition.controller, { no: 'Ein Controller geht hier nicht.', unknown: 'Ob ein Controller geht, ist nicht geprüft.' });
    return edition.needsController ? [{ level: 'no', text: 'Diese Ausgabe gibt es nur zusammen mit einem Controller.' }] : [];
  }

  const checkMusic = (program, { music }) => remarkOn(music === 'files' || program.music.includes(music), { no: `${answerLabel('music', music)} nennt der Hersteller nicht.` });

  function checkRecording(program, edition, { wants, music, control }) {
    if (!wants.includes('record')) return [];
    if (edition.record && edition.recordNeedsController && control !== 'controller') return [{ level: 'no', text: 'Ohne Controller läuft nur der Practice Mode, und der nimmt nicht auf.' }];
    if (edition.record && music !== 'files') {
      return remarkOn(program.recordsStreams, { no: 'Gestreamte Songs lassen sich nicht aufnehmen. Mit eigenen Dateien geht es.', unknown: 'Ob sich gestreamte Songs aufnehmen lassen, ist nicht geprüft.' });
    }
    return remarkOn(edition.record, { no: 'Aufnehmen geht hier nicht.' });
  }

  function checkStems(program, edition, { wants, music }) {
    if (!wants.includes('stems')) return [];
    if (edition.stems && program.stemsNotWith?.includes(music)) return [{ level: 'no', text: `Songs von ${answerLabel('music', music)} lassen sich nicht trennen.` }];
    if (edition.stems && music !== 'files' && !program.stemsWithStreams) return [{ level: 'maybe', text: 'Ob sich auch gestreamte Songs trennen lassen, ist nicht geprüft.' }];
    return remarkOn(edition.stems, { no: program.stemsWhyNot ?? 'Gesang und Musik trennen geht hier nicht.', unknown: 'Ob diese Ausgabe Songs trennt, ist nicht geprüft.' });
  }

  function checkBudget({ price }, { budget }) {
    if (price.free || budget === 'any') return [];
    if (budget === 'free') return [{ level: 'no', text: 'Diese Ausgabe kostet Geld.' }];
    return price.once === undefined ? [{ level: 'no', text: 'Diese Ausgabe gibt es nur im Abo.' }] : [];
  }

  function judgeEdition(program, edition, answers) {
    const remarks = [
      ...checkSystem(program, edition, answers), ...checkControl(edition, answers), ...checkMusic(program, answers),
      ...checkRecording(program, edition, answers), ...checkStems(program, edition, answers), ...checkBudget(edition, answers),
    ];
    const count = (level) => remarks.filter((remark) => remark.level === level).length;
    return { edition, remarks, misses: count('no'), verdict: count('no') ? 'no' : (count('maybe') ? 'maybe' : 'yes') };
  }

  /** @returns {{ verdict: 'yes' | 'maybe' | 'no', edition: object, remarks: { level: string, text: string }[], isWrongSystem?: boolean }} */
  function judgeProgram(name, answers) {
    const results = offers[name].editions.map((edition) => judgeEdition(offers[name], edition, answers));
    const best = results.find(({ verdict }) => verdict === 'yes') ?? results.find(({ verdict }) => verdict === 'maybe');
    if (best) return best;
    // Läuft keine Ausgabe auf dem Gerät, ist alles andere egal.
    const systemRemarks = results.map(({ edition }) => checkSystem(offers[name], edition, answers));
    if (systemRemarks.every(([remark]) => remark?.level === 'no')) return { ...results[0], remarks: systemRemarks[0], isWrongSystem: true };
    // Sonst erklärt sich das Programm mit der Ausgabe, der am wenigsten fehlt. Bei Gleichstand mit der größeren, denn die kann mehr.
    const nearest = results.reduce((first, next) => (next.misses <= first.misses ? next : first));
    return { ...nearest, remarks: nearest.remarks.filter(({ level }) => level === 'no') };
  }

  const countFits = (answers) => djPrograms.filter(({ name }) => judgeProgram(name, answers).verdict === 'yes').length;

  /**
   * Sucht die eine Antwort, die am meisten hilft, wenn nichts passt. Das Gerät bleibt, denn das kauft niemand mal eben neu.
   * @returns {{ number: number, label: string, isDropped: boolean, fits: number } | null}
   */
  function suggestChange(answers) {
    const changes = questions.flatMap(({ id, answers: options, isMultiple }, index) => {
      if (id === 'system') return [];
      const others = isMultiple ? options.filter(({ value }) => answers[id].includes(value)) : options.filter(({ value }) => value !== answers[id]);
      return others.map(({ value, label }) => {
        const next = { ...answers, [id]: isMultiple ? answers[id].filter((entry) => entry !== value) : value };
        return { number: index + 1, label, isDropped: Boolean(isMultiple), fits: countFits(next) };
      });
    });
    const best = changes.reduce((first, next) => (next.fits > first.fits ? next : first), { fits: 0 });
    return best.fits ? best : null;
  }

  Object.assign(window.Studio, { judgeProgram, suggestChange });
})();
