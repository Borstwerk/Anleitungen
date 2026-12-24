/*
 * Der Übergang in sieben Schritten. `setup` stellt die Züge auf: Startschlag von A und B, Lautstärke und Bass.
 * `controls` nennt die Bedienelemente. Ziele bekommen { trip, heard, call, report, memory },
 * `hurdle` nennt, was vor dem Ziel noch fehlt oder schiefging.
 */
(() => {
  'use strict';

  const CLOSE = 1.6; // Schläge, so genau muss „Jetzt“ kommen
  const EDGE = 4; // Schläge, so nah am Wagenanfang muss der Basstausch liegen
  const BEATS_PER_BAR = 4;
  const PASSED = 5; // Punkte im Bericht

  const needsA = (trip) => (trip.isRunning('a') ? null : { text: 'Starte zuerst Song A.', point: 'a' });
  const needsBoth = (trip) => (trip.isRunning('a') && trip.isRunning('b') ? null : { text: 'Drück auf Start.', point: 'a' });

  const keepsBass = (trip) => (trip.scene.b.low < -0.3 ? { text: 'Lass den Bass von B noch drin. Du sollst erst hören, was passiert.', point: 'b.low' } : null);

  function isLinedUp(trip) {
    const bars = Math.round(Math.abs(trip.partOffset()) / BEATS_PER_BAR);
    if (!trip.isRunning('b') || !bars) return null;
    return { text: `B ist ${bars === 1 ? 'einen Takt' : `${bars} Takte`} daneben. Halt B an und versuch es beim nächsten Wagen.`, point: 'b' };
  }

  const isSwapLate = (trip) => (trip.swap !== null && Math.abs(trip.swap) > EDGE
    ? { text: 'Getauscht, aber mitten im Wagen. Tausch zurück und warte auf den nächsten.', point: 'swap' } : null);

  const steps = [
    {
      name: 'wagen', title: 'Wagen zählen', setup: { a: 20, fader: { b: 0 } }, controls: ['a', 'call'],
      text: 'Ein Song ist ein Zug. Jeder Wagen ist ein Teil und meist acht Takte lang. Mit jedem neuen Wagen kommt etwas dazu oder fällt etwas weg.',
      goals: [
        { text: 'Starte Song A.', point: 'a', isMet: ({ trip }) => trip.isRunning('a') },
        { text: 'Hör hin und drück auf „Jetzt“, sobald ein neuer Wagen beginnt.', point: 'call', hurdle: needsA, isMet: ({ call }) => call !== null && Math.abs(call) <= CLOSE },
      ],
      praise: 'Genau da. Wer die Wagen hört, weiß Sekunden vorher, wann etwas passiert, und muss nicht auf den Bildschirm starren.',
    },
    {
      name: 'vorhoeren', title: 'Erst du, dann alle', setup: { a: 4, fader: { b: 0 } }, controls: ['a', 'b', 'ears'],
      text: 'Den nächsten Song hörst zuerst nur du, im Kopfhörer. Seine Lautstärke bleibt dabei unten, also merkt draußen niemand etwas.',
      goals: [
        { text: 'Starte A für die Gäste.', point: 'a', isMet: ({ trip }) => trip.isRunning('a') },
        { text: 'Setz bei B den Kopfhörer auf.', point: 'ears', hurdle: needsA, isMet: ({ trip }) => trip.isListening },
        { text: 'Starte B und hör kurz hinein.', point: 'b', hurdle: needsA, isMet: ({ trip }) => trip.isRunning('b') && trip.beatOf('b') > 6 && trip.beatOf('b') < 120 },
        { text: 'Nimm den Kopfhörer wieder ab.', point: 'ears', isMet: ({ trip }) => !trip.isListening },
      ],
      praise: 'Zug B fährt schon, nur eben unter der Straße. Im Kopfhörer suchst du die richtige Stelle, ohne dass es jemand hört.',
    },
    {
      name: 'andocken', title: 'Wagen an Wagen', setup: { a: 84, fader: { b: 0.8 }, low: { b: -1 } }, controls: ['a', 'b'],
      text: 'B soll einfahren, wenn bei A ein neuer Wagen beginnt. Dann fangen auch alle späteren Teile gemeinsam an.',
      goals: [
        { text: 'Starte A.', point: 'a', isMet: ({ trip }) => trip.isRunning('a') },
        {
          text: 'Starte B genau beim nächsten Wagen.', point: 'b', hurdle: (trip) => needsA(trip) ?? isLinedUp(trip),
          isMet: ({ trip }) => trip.isRunning('b'),
        },
      ],
      praise: 'Die Lücken zwischen den Wagen liegen nebeneinander. Den Takt hat Sync für dich getroffen, den richtigen Teil musst du selbst finden.',
    },
    {
      name: 'elefanten', title: 'Zwei Elefanten', setup: { a: 66, b: 2, fader: { b: 0 } }, controls: ['start', 'faderB', 'lowB'],
      text: 'Der Bass ist schwer wie ein Elefant. Einen trägt die Strecke gut. Steht auf beiden Zügen einer, wackelt alles.',
      goals: [
        { text: 'Starte und schieb die Lautstärke von B ganz hoch.', point: 'b.fader', hurdle: (trip) => needsBoth(trip) ?? keepsBass(trip), isMet: ({ trip, heard }) => heard.mood === 'mud' && trip.scene.b.fader > 0.85 },
        { text: 'Das dröhnt! Lass die Luft aus Elefant B: Bass ganz nach links.', point: 'b.low', hurdle: needsBoth, isMet: ({ trip }) => trip.scene.b.low < -0.9 },
      ],
      praise: 'Viel besser. Merk dir die Reihenfolge: Erst den Bass von B rausnehmen, dann B laut machen. So dröhnt es gar nicht erst.',
    },
    {
      name: 'tauschen', title: 'Der Tausch', setup: { a: 80, b: 16, low: { b: -1 } }, controls: ['start', 'swap', 'lowA', 'lowB'],
      text: 'Irgendwann muss B den Bass bekommen. Am besten klingt das am Anfang eines Wagens: bei A raus, bei B rein, im selben Moment.',
      goals: [{
        text: 'Tausch die Elefanten, wenn der nächste Wagen beginnt.', point: 'swap', hurdle: (trip) => needsBoth(trip) ?? isSwapLate(trip),
        isMet: ({ trip }) => trip.swap !== null,
      }],
      praise: 'Das ist der eigentliche Übergang. Ab hier führt B, obwohl A noch läuft. Im echten Pult drehst du dafür zwei Knöpfe auf einmal.',
    },
    {
      name: 'aussteigen', title: 'A verabschieden', setup: { a: 98, b: 34, low: { a: -1 } }, controls: ['start', 'faderA', 'a'],
      text: 'A hat keinen Bass mehr und wird nicht gebraucht. Lass ihn langsam verschwinden, dann fällt es niemandem auf.',
      goals: [
        { text: 'Zieh die Lautstärke von A langsam ganz nach unten.', point: 'a.fader', hurdle: needsBoth, isMet: ({ trip }) => trip.scene.a.fader < 0.05 },
        { text: 'Halt A an. Das Deck ist frei für den nächsten Song.', point: 'a', isMet: ({ trip }) => !trip.isRunning('a') },
      ],
      praise: 'Alle sind umgestiegen, und keiner hat aufgehört zu tanzen. Mehr ist ein Übergang nicht.',
    },
    {
      name: 'ganz', title: 'Der ganze Übergang', setup: { a: 52, fader: { b: 0 }, low: { b: -1 } }, controls: ['a', 'b', 'swap', 'retry', 'demo', 'faderA', 'faderB'], isRecorded: true,
      text: 'Jetzt am Stück: B beim nächsten Wagen starten und laut machen, einen Wagen später den Bass tauschen, dann A ausblenden. Zwei Wagen nach dem Start von B ist A zu Ende.',
      goals: [{
        text: 'Bring alle von A nach B.', point: null,
        hurdle(trip, report) {
          const missed = report?.filter(({ isGood }) => !isGood) ?? [];
          if (missed.length) return { text: `${PASSED - missed.length} von ${PASSED}. ${missed[0].hint}`, point: null };
          return trip.isRunning('a') || report ? null : { text: 'Bring alle von A nach B. Starte zuerst A.', point: 'a' };
        },
        isMet: ({ report }) => report !== null,
      }],
      praise: 'Fünf von fünf! Dein erster sauberer Übergang. Der Fahrtenschreiber weiter unten zeigt ihn dir noch einmal.',
    },
  ];

  const freePlay = {
    title: 'Freie Fahrt', setup: { a: 52, fader: { b: 0 }, low: { b: -1 } }, controls: ['a', 'b', 'swap', 'retry', 'demo', 'faderA', 'faderB', 'lowA', 'lowB'], isRecorded: true,
    text: 'Fahr, wie du willst. Der Fahrtenschreiber läuft mit und zeigt dir danach, was gut war.',
  };

  Object.assign(window.Studio, { tourSteps: steps, freePlay });
})();
