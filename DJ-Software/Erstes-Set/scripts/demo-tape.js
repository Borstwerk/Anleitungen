/* Das Übungsband für Schritt 6: vier Songs, drei Wechsel, einer davon hakt. */
(() => {
  'use strict';

  const { songForm, clipData, judgeChange } = window.Studio;
  const { songOf, tempoFor, canSync, CHANGES, OUTRO } = songForm;

  const LEVEL = 0.5;
  const FIRST_BEAT = 32;
  const LAST_BEATS = 16; // so lange läuft der letzte Song noch
  const PLAN = [['nachtbus', 'blend'], ['morgenlicht', 'blend'], ['rolltreppe', 'echo'], ['discokugel', null]];

  /** Alle Wechsel liegen am Anfang des Outros. Der mittlere hakt, weil die Tempos nicht passen. */
  function createDemoTape() {
    const changes = [];
    let enter = 'cut';
    let start = 0;
    let tempo = songOf(PLAN[0][0]).tempo;
    const clips = PLAN.map(([name, type], index) => {
      const song = songOf(name);
      const data = clipData.describe(song, tempo, start, { entry: index ? CHANGES[enter].entry : FIRST_BEAT, enter });
      if (!type) return data;
      const next = songOf(PLAN[index + 1][0]);
      start = clipData.timeAt(data, OUTRO);
      data.exit = { type, at: start };
      changes.push(judgeChange({ type, beat: OUTRO, isHeld: false, isSynced: canSync(tempo, next), pause: 0, from: song, to: next, time: start }));
      tempo = tempoFor(type, tempo, next);
      enter = type;
      return data;
    });
    return { clips, changes, levels: [{ time: 0, level: LEVEL }], length: start + (LAST_BEATS * 60) / tempo };
  }

  window.Studio.createDemoTape = createDemoTape;
})();
