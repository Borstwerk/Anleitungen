/*
 * Vom ersten Pegel bis zum fertigen Band in sieben Schritten.
 * `setup`: Songs, Pegel und wo die Musik einsetzt. `controls`: was links dazugehört ('level', 'changes', 'jumps', 'songs').
 * Ziele: `isMet` bekommt { live, tape, demo, memory }. `expects` ist das Urteil, das der Wechsel haben soll, `retry` steht da, wenn es anders kam.
 * `needsTape`: Das Ziel zählt nur bei laufendem Band.
 */
(() => {
  'use strict';

  const { FIRST_SET } = window.Studio.songForm;
  const GOOD_LEVEL = { low: 0.45, high: 0.95 };
  const LISTENING = 8; // Schläge
  const SAFE = 0.48; // Reglerstellung

  const [, SECOND, THIRD] = FIRST_SET;

  /** Zählt Schläge, in denen `isFine` durchgehend galt. */
  function holdsFor(beats, isFine) {
    return (context) => {
      const { memory, live } = context;
      if (!live.isPlaying || !isFine(context)) { memory.since = null; return false; }
      memory.since ??= live.heardBeats;
      if (live.heardBeats < memory.since) memory.since = live.heardBeats;
      return live.heardBeats - memory.since >= beats;
    };
  }

  /** Ziel: einen Wechsel mit diesem Urteil hören. */
  const changed = (name, type) => ({ live }) => live.lastChange?.name === name && (!type || live.lastChange.type === type) && live.heardBeats >= LISTENING + 2;

  const steps = [
    {
      name: 'pegel', title: 'Zu laut bleibt zu laut', controls: ['level'], setup: { level: 1, start: { entry: 16 }, repeats: true },
      text: 'Die Nadel zeigt, wie laut es auf dem Band ankommt. Im roten Feld schneidet die Aufnahme die Spitzen ab. Das kratzt und lässt sich später nicht mehr reparieren.',
      goals: [
        { text: 'Drück „Musik ab“ und hör auf das Kratzen.', point: 'music', isMet: holdsFor(6, ({ live }) => live.level > 0.85) },
        { text: 'Dreh den Pegel zurück, bis die Nadel knapp vor dem roten Feld bleibt.', point: 'level', isMet: holdsFor(LISTENING, ({ peak }) => peak > GOOD_LEVEL.low && peak < GOOD_LEVEL.high) },
      ],
      praise: 'Genau so. Lass ruhig etwas Luft: Leise kannst du später lauter machen, zerkratzt bleibt zerkratzt. Nur viel zu leise soll es auch nicht sein, sonst hebst du das Rauschen mit an.',
    },
    {
      name: 'band', title: 'Erst das Band', controls: [], setup: { level: SAFE },
      text: 'Die häufigste Panne beim ersten Set: Es war toll, und niemand hat aufgenommen. Also kommt vor dem ersten Song immer das Band.',
      goals: [
        { text: 'Drück „Aufnahme“ und schau, ob das rote Licht brennt.', point: 'rec', isMet: ({ live }) => live.isRecording && !live.isPlaying },
        { text: 'Jetzt „Musik ab“.', point: 'music', needsTape: true, isMet: ({ live }) => live.isPlaying && live.heardBeats >= LISTENING },
        { text: 'Und wieder „Stopp“. Schau, was rechts auf der Spule liegt.', point: 'stop', isMet: ({ live, tape }) => Boolean(tape) && !live.isPlaying },
      ],
      praise: 'Der helle Rand auf der Spule ist die Stille vor der Musik. Die schneidest du später weg. Einen fehlenden Anfang kannst du nicht ankleben.',
    },
    {
      name: 'wechsel', title: 'Auf Ansage wechseln', controls: [], setup: { level: SAFE, start: { entry: 32 } },
      text: 'Jeder Balken rechts ist ein Song: vorn das Intro, hinten das Outro, dazwischen spielt alles. Am besten liegt das Intro des nächsten Songs genau auf dem Outro. „Wechsel“ wartet immer auf die nächste volle Acht.',
      goals: [
        { text: 'Drück „Musik ab“ und dann „Wechsel“, kurz bevor das Outro beginnt.', point: 'change', expects: 'clean', retry: 'Drück „Musik ab“ und warte auf die Marke im Balken.', isMet: changed('clean') },
      ],
      praise: 'Zwei Beats übereinander, dann wandert der Bass. Diesen Übergang kennst du aus Station 4, hier erledigt ihn die Maschine. Du kümmerst dich nur noch um den Zeitpunkt.',
    },
    {
      name: 'tempo', title: 'Wenn das Tempo nicht passt', controls: ['changes'], setup: { level: SAFE, songs: [SECOND, THIRD], start: { entry: 32 } },
      text: '„Rolltreppe“ passt in der Tonart, ist aber viel schneller. Angleichen geht nur ein paar Prozent weit. Wer trotzdem überblendet, hört zwei Songs stolpern.',
      goals: [
        { text: 'Probier es: „Musik ab“, dann mit „Überblenden“ wechseln.', point: 'music', expects: 'stumble', retry: 'Stell auf „Überblenden“ und drück „Musik ab“.', isMet: changed('stumble') },
        { text: 'Und jetzt mit „Echo“ oder „Schnitt“, wieder zum Outro.', point: 'music', expects: 'clean', retry: 'Stell auf „Echo“ oder „Schnitt“ und drück „Musik ab“.', isMet: changed('clean') },
      ],
      praise: 'Der alte Song verabschiedet sich, der neue fängt frisch an. So springst du in jedes Tempo. Zwei solche Stellen im Set reichen, sonst verlieren die Leute den Faden.',
    },
    {
      name: 'panne', title: 'Der nächste Song fehlt', controls: [], setup: { level: SAFE, start: { entry: 40, arrives: 74 } },
      text: 'Du suchst noch, der Song lädt, jemand redet auf dich ein, und das Outro läuft ab. Kein Drama. Ein Loop verschafft dir so viel Zeit, wie du brauchst.',
      goals: [
        { text: 'Drück „Musik ab“. Sobald das Outro läuft, drück „Loop“.', point: 'loop', retry: 'Drück „Musik ab“ und rette dich mit „Loop“, solange das Outro noch läuft.', isMet: ({ live }) => live.isHeld },
        { text: 'Wenn „Morgenlicht“ geladen ist, drück „Wechsel“.', point: 'change', expects: 'clean', retry: 'Drück „Musik ab“ und rette dich mit „Loop“.', isMet: changed('clean') },
      ],
      praise: 'Niemand hat etwas gemerkt. Leg dir die Loop-Taste so, dass du sie blind findest.',
    },
    {
      name: 'hinhoeren', title: 'Zurückspulen und hinhören', controls: ['jumps'], setup: { level: SAFE, isDemo: true },
      text: 'Auf diesem Band liegt ein fremdes Set mit drei Wechseln. Einer davon hakt. Beim Auflegen überhört man das leicht, beim zweiten Hören nicht.',
      goals: [
        { text: 'Hör dir alle drei Wechsel an.', point: null, isMet: ({ demo }) => demo.heard.size === 3 },
        { text: 'Spring zu dem Wechsel, der hakt, und drück „Hier hakt es“.', point: null, isMet: ({ demo }) => demo.isFound },
      ],
      praise: 'Richtig, da liefen zwei Tempos übereinander. Schreib dir zu jedem Mitschnitt nur eine Stelle auf, die du beim nächsten Mal besser machst. Das reicht.',
    },
    {
      name: 'set', title: 'Dein erstes Set', controls: ['changes'], setup: { level: SAFE },
      text: 'Vier Songs, drei Wechsel, keine zwei Minuten. Jetzt hilft dir niemand mehr. Wenn etwas danebengeht, spiel einfach weiter. Das tun alle.',
      goals: [
        { text: 'Aufnahme. Dann Musik ab.', point: 'rec', needsTape: true, isMet: ({ live }) => live.isRecording && live.isPlaying && live.heardBeats > 1 },
        { text: 'Spiel alle vier Songs. Denk bei „Rolltreppe“ an das Tempo.', point: null, needsTape: true, isMet: ({ live }) => live.isRecording && live.index === live.songs.length - 1 },
        { text: 'Lass den letzten Song ausklingen und drück „Stopp“.', point: 'stop', isMet: ({ live, tape }) => Boolean(tape) && !live.isPlaying && tape.clips.length >= live.songs.length },
      ],
      praise: 'Das war dein erstes Set. Es liegt weiter unten unter „Dein Band“. Hör es an, gib ihm einen Namen und nimm es mit.',
    },
  ];

  const freePlay = {
    title: 'Offene Bühne', controls: ['changes', 'level'], setup: { level: SAFE, hasChoice: true },
    text: 'Such dir rechts deine eigenen vier Songs aus und nimm so viele Sets auf, wie du willst. Was auf dem Band liegt, findest du unten.',
  };

  Object.assign(window.Studio, { tourSteps: steps, freePlay });
})();
