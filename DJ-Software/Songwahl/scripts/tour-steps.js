/*
 * Die Party in sieben Schritten. `setup` stellt her, was der Schritt voraussetzt. `actions`: Knöpfe, die dazugehören.
 * `isMet` bekommt { party, pair, memory }. `pair` ist erst da, wenn beide Songs zu hören sind.
 */
(() => {
  'use strict';

  const isPair = (pair, first, second) => Boolean(pair) && [pair.a.name, pair.b.name].sort().join() === [first, second].sort().join();
  const MIXED_UP = { isArranged: false, hasLights: false };

  const steps = [
    {
      name: 'reibung', title: 'Zwei in der Mitte', setup: MIXED_UP, actions: [],
      text: 'Zwölf Songs stehen um die Tanzfläche. Bitte zwei hinein und hör, ob sie sich mögen. Damit nur der Klang zählt, laufen vorerst alle gleich schnell, und der zweite hat keinen Bass.',
      goals: [
        { text: 'Bitte „Rolltreppe“ in die Mitte.', point: 'rolltreppe', isMet: ({ party }) => party.state.a === 'rolltreppe' },
        { text: 'Hol „Discokugel“ dazu.', point: 'discokugel', isMet: ({ pair }) => isPair(pair, 'rolltreppe', 'discokugel') },
        { text: 'Und jetzt „Kellertreppe“. Hör auf die Akkorde.', point: 'kellertreppe', isMet: ({ pair }) => isPair(pair, 'rolltreppe', 'kellertreppe') },
      ],
      praise: 'Zwei Treppen, ein Streit. Der Takt stimmt, trotzdem reibt es sich. Schuld ist die Tonart.',
    },
    {
      name: 'uhr', title: 'Die Tonart-Uhr', setup: MIXED_UP, actions: ['arrange'],
      text: 'Fast jeder Song hat einen Ton, zu dem alles zurückwill: seine Tonart. DJ-Programme schreiben sie als Zahl mit Buchstabe. A heißt Moll und klingt eher ernst, B heißt Dur und klingt eher hell.',
      goals: [{ text: 'Stell alle an ihren Platz.', point: null, isMet: ({ party }) => party.state.isArranged }],
      praise: 'Zwölf Zahlen im Kreis wie auf einer Uhr, innen A, außen B. Leere Felder sind Tonarten, die in deiner Kiste fehlen.',
    },
    {
      name: 'zahl', title: 'Gleiche Zahl', setup: { hasLights: false }, actions: ['clear'],
      text: 'Zwei Songs mit derselben Zahl benutzen dieselben Töne, auch wenn einer A und der andere B ist. Sie passen fast immer.',
      goals: [{ text: 'Bring zwei Songs mit gleicher Zahl zusammen.', point: null, isMet: ({ pair }) => pair?.key === 'partner' }],
      praise: 'Von A nach B wird es heller, von B nach A ernster. So änderst du die Stimmung, ohne dass es kracht.',
    },
    {
      name: 'nachbarn', title: 'Einen Schritt weiter', setup: { hasLights: false }, actions: ['clear'],
      text: 'Auch die Nachbarn im selben Ring mögen sich. Von 8A sind das 7A und 9A. Nach der 12 kommt wieder die 1.',
      goals: [
        { text: 'Bring zwei Nachbarn mit gleichem Buchstaben zusammen.', point: null, isMet: ({ pair }) => pair?.key === 'neighbour' },
        { text: 'Und jetzt absichtlich falsch: Such ein Paar, das sich die Ohren zuhält.', point: null, isMet: ({ pair }) => pair?.key === 'clash' },
      ],
      praise: 'Mehr Regeln gibt es nicht: gleiche Zahl oder ein Schritt daneben. Ab jetzt leuchten die passenden Felder für dich.',
    },
    {
      name: 'tempo', title: 'Das Tempo redet mit', setup: { isEqualTempo: false }, actions: ['clear'],
      text: 'Jetzt laufen alle in ihrem echten Tempo. Was mehr als etwa sechs Prozent auseinanderliegt, müsstest du hörbar verbiegen.',
      goals: [
        { text: 'Bitte „Nachtbus“ in die Mitte. Er hat 124 BPM.', point: 'nachtbus', isMet: ({ party }) => party.state.a === 'nachtbus' },
        {
          text: 'Drei Freunde wippen mit. Wer passt auch zum Tempo?', point: null,
          isMet: ({ pair }) => pair?.a.name === 'nachtbus' && pair.isKeyFitting && pair.tempo.isFitting,
        },
      ],
      praise: '124 und 128 liegen drei Prozent auseinander, das merkt niemand. Halb und doppelt zählt auch: „Hinterhof“ mit 86 bleibt im Takt von „Rolltreppe“ mit 174, nur ihre Tonarten streiten.',
    },
    {
      name: 'halbton', title: 'Ein bisschen nachhelfen', setup: { a: 'rolltreppe', b: 'kellertreppe' }, actions: ['down', 'up'],
      text: 'Dein Programm kann einen Song höher oder tiefer machen, ohne das Tempo zu ändern. Ein Halbton springt auf der Uhr sieben Felder weit. Mehr als zwei klingen schnell künstlich.',
      goals: [{ text: 'Versöhne die beiden Treppen. Ein Halbton genügt.', point: 'kellertreppe', isMet: ({ pair }) => isPair(pair, 'rolltreppe', 'kellertreppe') && pair.isKeyFitting }],
      praise: 'Dasselbe Paar vom Anfang, nur einen Halbton verschoben. Probier auch die andere Richtung. Laut Uhr passen beide, aber sie klingen nicht gleich gut.',
    },
    {
      name: 'polonaise', title: 'Die Polonaise', setup: { isChaining: true, isEqualTempo: false }, actions: ['undo'],
      text: 'Ein Set ist eine Kette. Jeder Song muss nur zum vorigen passen, und hier soll es dabei schneller werden. Die Kiste ist klein, deshalb sind die Sprünge im Tempo groß.',
      goals: [{
        text: 'Häng fünf Songs aneinander, vom langsamsten zum schnellsten.', point: null,
        isMet: ({ party }) => party.state.chain.length === party.CHAIN_LENGTH,
      }],
      praise: 'Fünf Songs, vier Übergänge, und keiner hält sich die Ohren zu. Es gibt noch andere Wege, probier es ruhig noch einmal.',
    },
  ];

  const freePlay = {
    title: 'Freie Partnerwahl', setup: { isEqualTempo: false }, actions: ['down', 'up', 'clear', 'chain'],
    text: 'Probier alle Paare aus. Leuchtende Felder passen zur Tonart, die Schilder zeigen das Tempo. Und wenn dir etwas Verbotenes gefällt, hast du recht: Dein Ohr entscheidet.',
  };

  Object.assign(window.Studio, { tourSteps: steps, freePlay });
})();
