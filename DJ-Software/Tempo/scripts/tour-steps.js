/*
 * Der Lauf in sieben Schritten. `setup` legt zwei Songs auf: `pitch` ist das Tempo von B (-1 bis 1), `lag` sein Versatz in Schlägen,
 * `gridShift` ein Fehler im Raster. `isBlind` versteckt Zahlen und Abstand. `controls` nennt die Bedienelemente.
 * `isMet` bekommt { pair, heard, guesses, memory }.
 */
(() => {
  'use strict';

  const SAME_TEMPO = 0.051; // BPM
  const GUESSES = 3;
  const HOLD_BEATS = 16;
  const ONE = 0.4; // Schläge, so nah muss die Eins von B an der von A sein

  const hasSameTempo = (pair) => Math.abs(pair.tempoOf('a') - pair.tempoOf('b')) < SAME_TEMPO;
  /** Tempo von B, das genau zu A passt, als Reglerstellung. */
  const matching = (tempoA, tempoB) => (tempoA / tempoB - 1) / 0.08;
  /** Der Beat dieses Songs liegt neben seinem Raster. Beide Ziele teilen sich das Paar, damit es zwischendurch weiterläuft. */
  const crookedPair = { songs: ['nachtbus', 'zebra'], lag: 0.1, gridShift: 0.3 };

  const steps = [
    {
      name: 'stolpern', title: 'Drei Beine', setup: { songs: ['nachtbus', 'morgenlicht'] }, controls: ['start'],
      text: 'A läuft 124 Schritte pro Minute, B läuft 128. Ein Bein ist zusammengebunden. Das geht gut, solange beide gleichzeitig auftreten.',
      goals: [{ text: 'Drück auf Start und warte, bis sie stolpern.', point: 'start', isMet: ({ heard }) => heard.apartTime > 0.8 }],
      praise: 'Nur vier BPM Unterschied, und nach wenigen Sekunden passt nichts mehr. Genau so klingt ein Übergang, bei dem das Tempo nicht stimmt.',
    },
    {
      name: 'ohr', title: 'Wer ist schneller?', setup: { songs: ['zebra', 'discokugel'] }, controls: ['start', 'guess'], isBlind: true,
      text: 'Links hörst du A, rechts B, am besten mit Kopfhörern. Beide starten zusammen. Danach kommt B entweder immer früher oder immer später.',
      goals: [{ text: `Starte und errate es ${GUESSES}-mal richtig.`, point: 'start', isMet: ({ guesses }) => guesses.right >= GUESSES }],
      praise: 'Das ist die wichtigste Übung überhaupt. Wer hört, wohin ein Song rutscht, weiß auch, in welche Richtung er regeln muss.',
    },
    {
      name: 'tempo', title: 'Gleich schnell', setup: { songs: ['nachtbus', 'morgenlicht'], lag: 0.3 }, controls: ['start', 'tempo'],
      text: 'Der Tempo-Schieber macht einen Song schneller oder langsamer. A läuft ja schon für die Gäste, also passt sich B an.',
      goals: [{ text: 'Stell B auf dasselbe Tempo wie A.', point: 'tempo', isMet: ({ pair }) => pair.isPlaying('b') && hasSameTempo(pair) }],
      praise: 'Gleich schnell sind sie. Zusammen sind sie nicht, denn B tritt immer noch daneben. Der Abstand bleibt jetzt aber gleich.',
    },
    {
      name: 'schieben', title: 'Anschieben', setup: { songs: ['nachtbus', 'morgenlicht'], pitch: matching(124, 128), lag: -0.3 }, controls: ['start', 'push'],
      text: 'Jetzt fehlt nur ein kleiner Schubs. Er macht B für einen Moment schneller oder langsamer, danach gilt wieder das alte Tempo.',
      goals: [{ text: 'Schieb B, bis beide gleichzeitig auftreten.', point: 'push', isMet: ({ heard }) => heard.steadyBeats > 4 && heard.pace === 'together' }],
      praise: 'Zwei Bassdrums, die wie eine klingen: Das ist Beatmatching. Erst das Tempo, dann der Schubs, immer in dieser Reihenfolge.',
    },
    {
      name: 'eins', title: 'Die Eins', setup: { songs: ['discokugel', 'nachtbus'], pitch: matching(120, 124) }, controls: ['startA', 'startB', 'push'],
      text: 'Vier Schläge sind ein Takt, der erste heißt die Eins. Zähl mit: 1, 2, 3, 4. Auf dem Band ist sie der breite Strich.',
      goals: [
        { text: 'Starte A.', point: 'startA', isMet: ({ pair }) => pair.isPlaying('a') },
        {
          text: 'Starte B genau, wenn A auf der Eins ist. Daneben? Anhalten und noch mal.', point: 'startB',
          isMet: ({ pair, heard }) => pair.isPlaying('b') && Math.abs(heard.barPhase) < ONE,
        },
        { text: 'Schieb B noch genau darunter.', point: 'push', isMet: ({ heard }) => heard.steadyBeats > 4 && Math.abs(heard.barPhase) < 0.1 },
      ],
      praise: 'Eins auf Eins. Startet B auf der Zwei, passen zwar die Schritte, aber Klatscher und Melodien kommen an der falschen Stelle.',
    },
    {
      name: 'blind', title: 'Ohne Zahlen', setup: { songs: ['kellertreppe', 'blitzeis'], isRandom: true }, controls: ['start', 'tempo', 'push'], isBlind: true,
      text: 'Alles auf einmal, und die BPM bleiben geheim. Rutscht B nach vorn, mach ihn langsamer. Rutscht er zurück, mach ihn schneller. Dazwischen schieben.',
      goals: [{ text: `Halte beide ${HOLD_BEATS} Schläge lang im Gleichschritt.`, point: 'tempo', isMet: ({ heard }) => heard.steadyBeats >= HOLD_BEATS }],
      praise: 'Von Hand gemischt! Am Anfang dauert das Minuten, mit Übung wenige Sekunden. Beim Auflegen regelst du ständig ein bisschen nach.',
    },
    {
      name: 'sync', title: 'Und jetzt Sync', setup: { songs: ['nachtbus', 'discokugel'], lag: 0.4 }, controls: ['start', 'sync', 'push'],
      text: 'Sync macht beides auf Knopfdruck: Tempo angleichen und Schläge zusammenrücken. Benutz es ruhig, aber hör weiter hin.',
      goals: [
        { text: 'Drück auf Sync.', point: 'sync', isMet: ({ pair, heard }) => pair.state.isSynced && heard.steadyBeats > 3 },
        {
          text: 'Neuer Song. Drück wieder auf Sync und hör genau hin.', point: 'sync', setup: crookedPair,
          isMet: ({ pair, heard }) => pair.state.isSynced && heard.apartTime > 2,
        },
        {
          text: 'Die Striche passen, die Füße nicht. Schieb B zurecht.', point: 'push', setup: crookedPair,
          isMet: ({ heard }) => heard.steadyBeats > 4 && heard.pace === 'together',
        },
      ],
      praise: 'Sync vertraut dem Raster, und bei diesem Song liegt es daneben. Du hast es gehört, das Programm nicht. Berichtigen kannst du es wie in Station 2.',
    },
  ];

  const freePlay = {
    title: 'Freier Lauf', setup: { songs: ['nachtbus', 'morgenlicht'], isRandom: true }, controls: ['start', 'tempo', 'push', 'sync', 'next'],
    text: 'Hol dir immer neue Paare und bring sie zusammen. Zehn am Tag, und nach ein paar Wochen machst du es nebenbei.',
  };

  Object.assign(window.Studio, { tourSteps: steps, freePlay });
})();
