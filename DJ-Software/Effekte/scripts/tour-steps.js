/*
 * Effekte in sieben Schritten. `setup` stellt die Songs auf, siehe `DEFAULTS` in fx-session.js.
 * `controls` nennt Tasten und Regler. Ziele bekommen { session, memory }, `hurdle` nennt, was vor dem Ziel noch fehlt oder schiefging.
 */
(() => {
  'use strict';

  const LISTEN = 4; // Schläge, so lange soll man eine Einstellung hören
  const TAIL_TIME = 2.5; // Sekunden, so lange klingt das Echo mindestens nach
  const ON_THE_ONE = 0.75; // so genau muss die Eins getroffen sein, in Schlägen
  const HAND_OVER = 2.5; // Sekunden, länger darf nach dem Rückspulen keine Stille sein
  const CENTERED = 0.15;

  const running = ({ session }) => session.isPlaying('a');
  const needsStart = (session) => (session.isPlaying('a') ? null : { text: 'Starte Song A, sonst ist der Spiegel leer.', point: 'a' });
  const startGoal = { text: 'Starte Song A.', point: 'a', isMet: running };

  /** Ein Ziel, bei dem ein Effekt ein paar Schläge lang allein laufen soll. */
  const listenTo = (effect, text) => ({
    text, point: effect, hurdle: needsStart,
    isMet: ({ session }) => session.isOn(effect) && session.heardBeats >= LISTEN,
  });
  const listenAt = (beats, point, text) => ({
    text, point, hurdle: (session) => needsStart(session) ?? (session.isOn('echo') ? null : { text: 'Das Echo ist aus. Schalte es wieder ein.', point: 'echo' }),
    isMet: ({ session }) => session.options.beats === beats && session.heardBeats >= LISTEN,
  });

  const isOnTheOne = (session, effect) => session.release?.effect === effect && Math.abs(session.distanceToOne(session.release.beat)) < ON_THE_ONE;

  /** Wer die Eins verfehlt, erfährt, wo er gelandet ist, und versucht es noch einmal. */
  function missedTheOne(effect, name) {
    return (session) => {
      if (!session.isPlaying('a')) return needsStart(session);
      if (session.isOn(effect) || isOnTheOne(session, effect)) return null;
      const beat = Math.round((((session.release?.beat ?? 1) % 4) + 4) % 4) % 4;
      return { text: `Das war Schlag ${beat + 1}. Schalte ${name} wieder ein und warte auf die rote Lampe.`, point: effect };
    };
  }

  const isEndingWith = (effect) => ({ session }) => session.ending?.effect === effect;

  /** Nach dem Rückspulen muss B schnell da sein. */
  function isTooSlow(session) {
    const arrival = session.isPlaying('b') ? session.startTimes.b : session.now();
    if (session.isPlaying('a') || arrival - session.ending.time < HAND_OVER) return null;
    return { text: 'Zu lange Stille. Fang noch mal von vorn an und halte B bereit.', point: null };
  }

  const steps = [
    {
      name: 'echo', title: 'Der gute Abgang', setup: { beats: 0.75, amount: 0.7 }, controls: ['a', 'echo', 'fader', 'retry'],
      text: 'Vor dem großen Spiegel steht Song A. Im Glas siehst du, was aus dem Lautsprecher kommt. Je lauter, desto größer.',
      goals: [
        startGoal,
        { text: 'Schalte das Echo ein.', point: 'echo', hurdle: needsStart, isMet: ({ session }) => session.isOn('echo') && session.heardBeats > 2 },
        {
          text: 'Zieh die Lautstärke von A jetzt schnell ganz runter.', point: 'fader',
          hurdle: (session) => needsStart(session) ?? (session.isOn('echo') ? null : { text: 'Erst das Echo wieder einschalten, dann leise ziehen.', point: 'echo' }),
          isMet: ({ session }) => session.scene.a.fader < 0.08,
        },
        {
          text: 'Hör zu, wie das Echo allein verklingt.', point: null,
          isMet: ({ session, memory }) => { memory.since ??= session.now(); return session.now() - memory.since > TAIL_TIME; },
        },
      ],
      praise: 'So verlässt ein Song die Bühne mit Stil. Das klappt nur, wenn der Effekt hinter dem Lautstärkeregler sitzt. Wie das bei dir ist, steht weiter unten.',
    },
    {
      name: 'laenge', title: 'Im Takt bleiben', setup: { effects: ['echo'], beats: 0.5, amount: 0.75 }, controls: ['a', 'echo', 'beats'],
      text: 'Ein Echo passt zum Song, wenn seine Länge zum Takt passt. Deshalb stellst du sie in Schlägen ein und nicht in Sekunden.',
      goals: [
        startGoal,
        listenAt(1, 'whole', 'Stell die Länge auf 1 Schlag und hör vier Schläge lang zu.'),
        listenAt(0.25, 'quarter', 'Jetzt ¼ Schlag. Die Spiegelbilder rücken zeitlich zusammen.'),
        listenAt(0.75, 'dotted', 'Und jetzt ¾ Schlag.'),
      ],
      praise: 'Bei ¾ fällt das Echo zwischen die Schläge und füllt die Lücken. Das ist oft die schönste Einstellung.',
    },
    {
      name: 'hall', title: 'Die große Halle', setup: { a: 72, amount: 0.1 }, controls: ['a', 'reverb', 'amount'],
      text: 'Hall stellt den Song in einen großen Raum. Aufdrehen baut Spannung auf. Schaltest du ihn auf der Eins aus, steht der Song plötzlich direkt vor dir.',
      goals: [
        startGoal,
        { text: 'Schalte den Hall ein.', point: 'reverb', hurdle: needsStart, isMet: ({ session }) => session.isOn('reverb') },
        {
          text: 'Dreh die Stärke langsam ganz auf.', point: 'amount',
          hurdle: (session) => needsStart(session) ?? (session.isOn('reverb') ? null : { text: 'Der Hall ist aus. Schalte ihn wieder ein.', point: 'reverb' }),
          isMet: ({ session }) => session.options.amount > 0.95,
        },
        {
          text: 'Schalte ihn genau auf der Eins aus. Das ist die rote Lampe über dem Spiegel.', point: 'reverb', hurdle: missedTheOne('reverb', 'den Hall'),
          isMet: ({ session }) => isOnTheOne(session, 'reverb'),
        },
      ],
      praise: 'Genau auf der Eins. Dieser Moment wirkt stärker als der Hall selbst.',
    },
    {
      name: 'filter', title: 'Kopf ab, Füße weg', controls: ['a', 'filter'],
      text: 'Das Filter hat fast überall einen eigenen Knopf. Nach links verschwinden die Höhen, im Spiegel also der Kopf. Nach rechts gehen Bass und Füße.',
      goals: [
        startGoal,
        { text: 'Dreh das Filter ganz nach links.', point: 'filter', hurdle: needsStart, isMet: ({ session }) => session.scene.a.filter < -0.85 },
        { text: 'Jetzt langsam ganz nach rechts.', point: 'filter', hurdle: needsStart, isMet: ({ session }) => session.scene.a.filter > 0.85 },
        { text: 'Und zurück in die Mitte.', point: 'filter', hurdle: needsStart, isMet: ({ session }) => Math.abs(session.scene.a.filter) < CENTERED, rest: 'filter' },
      ],
      praise: 'Rechts gedreht macht das Filter Platz für den Bass des nächsten Songs. Darum steckt es in so vielen Übergängen.',
    },
    {
      name: 'farben', title: 'Vier Zerrspiegel', setup: { beats: 0.5, amount: 0.8, isExclusive: true }, controls: ['a', 'flanger', 'phaser', 'crusher', 'gate'],
      text: 'Diese vier färben den Klang. Hör dir jeden ein paar Schläge lang an. In diesem Schritt schaltet ein neuer Effekt den alten aus.',
      goals: [
        startGoal,
        listenTo('flanger', 'Flanger: mal dick, mal dünn, wie ein Düsenjet, der vorbeifliegt.'),
        listenTo('phaser', 'Phaser: Der Klang dreht sich in sich.'),
        listenTo('crusher', 'Crusher: alles grob und kantig, wie auf einer alten Spielkonsole.'),
        listenTo('gate', 'Gate: Der Klang wird im Takt in Scheiben geschnitten.'),
      ],
      praise: 'Das sind Gewürze. Ein paar Takte vor einem Wechsel reichen, und einer auf einmal ist genug.',
    },
    {
      name: 'roll', title: 'Der Stotterer', setup: { a: 72, beats: 0.5 }, controls: ['a', 'roll', 'beats'],
      text: 'Roll wiederholt ein winziges Stück. Unhörbar läuft der Song dahinter weiter, deshalb kommst du immer an der richtigen Stelle heraus.',
      goals: [
        startGoal,
        { text: 'Schalte Roll ein.', point: 'roll', hurdle: needsStart, isMet: ({ session }) => session.isOn('roll') },
        {
          text: 'Mach ihn schneller: Länge ¼ Schlag.', point: 'quarter',
          hurdle: (session) => needsStart(session) ?? (session.isOn('roll') ? null : { text: 'Roll ist aus. Schalte ihn wieder ein.', point: 'roll' }),
          isMet: ({ session }) => session.options.beats === 0.25,
        },
        { text: 'Schalte ihn auf der Eins aus, bei der roten Lampe.', point: 'roll', hurdle: missedTheOne('roll', 'Roll'), isMet: ({ session }) => isOnTheOne(session, 'roll') },
      ],
      praise: 'Sauber gelandet. Ein Roll über den letzten Schlag vor der Eins kündigt jeden Wechsel an.',
    },
    {
      name: 'schluss', title: 'Der harte Schnitt', setup: { b: 64 }, controls: ['a', 'brake', 'backspin', 'b', 'retry'],
      text: 'Bremse und Rückspulen beenden einen Song. Danach ist es still, bis der nächste kommt. Lange darf das nicht dauern.',
      goals: [
        startGoal,
        { text: 'Drück auf Bremse und schau in den Spiegel.', point: 'brake', hurdle: (session) => (session.isOn('brake') ? null : needsStart(session)), isMet: isEndingWith('brake') },
        { text: 'Hörst du die Stille? Starte Song A noch einmal.', point: 'a', isMet: running },
        {
          text: 'Jetzt richtig: Drück auf Rückspulen und starte sofort danach Song B.', point: 'backspin',
          hurdle: (session) => (session.isOn('backspin') ? null : needsStart(session)), isMet: isEndingWith('backspin'),
        },
        { text: 'Schnell, Song B!', point: 'b', hurdle: isTooSlow, isMet: ({ session }) => session.isPlaying('b') && !session.isPlaying('a') },
      ],
      praise: 'Harter Schnitt, neuer Song. Das weckt jeden auf, deshalb reicht es einmal am Abend.',
    },
  ];

  const freePlay = {
    title: 'Freies Spiel', setup: {},
    controls: ['a', 'b', 'echo', 'reverb', 'flanger', 'phaser', 'crusher', 'gate', 'roll', 'brake', 'backspin', 'beats', 'amount', 'filter', 'fader', 'retry'],
    text: 'Alle Spiegel sind frei. Schalte ruhig einmal alles gleichzeitig ein. Danach weißt du, warum ein Effekt fast immer reicht.',
  };

  Object.assign(window.Studio, { tourSteps: steps, freePlay });
})();
