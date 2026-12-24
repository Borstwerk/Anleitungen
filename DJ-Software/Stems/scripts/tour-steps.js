/*
 * Zerlegen und neu zusammensetzen in sieben Schritten. `setup` stellt her, was der Schritt voraussetzt, `actions`: Knöpfe dazu.
 * `isMet` bekommt { stack, heard }. `heard` sind die Schläge, die der jetzige Turm schon zu hören war.
 */
(() => {
  'use strict';

  const { partsOf, parts, songs } = window.Studio.stemParts;

  const BRIEFLY = 3; // Schläge, bis ein Ziel zählt
  const LONGER = 6;
  const [{ title: titleA }, { title: titleB }] = songs;

  /** Ziel: genau diese Teile hören. */
  const hears = (ids, beats = BRIEFLY) => ({ stack, heard }) => heard >= beats && stack.isExactly(ids);
  const INSTRUMENTAL = ['drums', 'bass', 'music'];

  const steps = [
    {
      name: 'zerlegen', title: 'Der Kopf geht ab', setup: { hasB: false }, actions: [],
      text: 'Dein Programm kann einen fertigen Song in vier Teile zerlegen. Sie heißen Stems: Schlagzeug, Bass, Musik und Gesang. Was auf dem Turm steckt, hörst du.',
      goals: [
        { text: 'Drück „Anhören“ und hör dir den ganzen Song an.', point: null, isMet: hears(partsOf('a')) },
        { text: 'Nimm den Kopf ab. Das ist der Gesang.', point: 'a-vocals', isMet: hears(partsOf('a', ...INSTRUMENTAL)) },
        { text: 'Und steck ihn wieder drauf.', point: 'a-vocals', isMet: hears(partsOf('a')) },
      ],
      praise: 'Ohne Gesang heißt der Song Instrumental. Der Rest lief einfach weiter, deshalb saß der Kopf danach wieder genau im Takt.',
    },
    {
      name: 'einzeln', title: 'Einer bleibt übrig', setup: { hasB: false }, actions: [],
      text: 'Jedes Teil läuft auch allein. So hörst du, wer im Song eigentlich was macht.',
      goals: [
        { text: 'Lass nur den Gesang übrig.', point: null, isMet: hears(partsOf('a', 'vocals')) },
        { text: 'Und jetzt nur das Schlagzeug.', point: null, isMet: hears(partsOf('a', 'drums')) },
      ],
      praise: 'Gesang allein heißt Acapella. Schlagzeug allein ist die einfachste Brücke zum nächsten Song: Es hat keine Akkorde, die sich reiben könnten.',
    },
    {
      name: 'reste', title: 'Es bleiben Krümel', setup: { hasB: false, parts: partsOf('a', 'vocals') }, actions: ['real'],
      text: 'Bis hier war die Trennung makellos, denn diese Songs entstehen in deinem Browser schon in Teilen. Bei einer fertigen Aufnahme muss dein Programm raten. Dabei bleiben Reste hängen.',
      goals: [
        { text: 'Schalte „Wie im Programm“ ein und hör hinter die Stimme.', point: null, isMet: ({ stack, heard }) => heard >= LONGER && stack.state.isReal && stack.isExactly(partsOf('a', 'vocals')) },
        { text: 'Steck das Schlagzeug dazu. Hörst du die Krümel noch?', point: 'a-drums', isMet: ({ stack, heard }) => heard >= LONGER && stack.state.isReal && stack.isExactly(partsOf('a', 'vocals', 'drums')) },
      ],
      praise: 'Sobald etwas anderes mitläuft, fallen die Krümel kaum noch auf. Einen nackten Stem lässt du deshalb am besten nur kurz stehen.',
    },
    {
      name: 'regler', title: 'Regler oder Stem?', setup: { hasB: false }, actions: ['lows'],
      text: 'Den Bass konntest du schon am Klangregler herausdrehen. Der weiß aber nicht, wem ein Ton gehört. Er nimmt allen die Tiefen weg.',
      goals: [
        { text: 'Dreh die Tiefen heraus und achte auf die Bassdrum.', point: null, isMet: ({ stack, heard }) => heard >= BRIEFLY && stack.state.isLowCut && stack.isExactly(partsOf('a')) },
        { text: 'Dreh sie wieder auf und nimm stattdessen das Teil „Bass“ vom Turm.', point: null, isMet: ({ stack, heard }) => heard >= BRIEFLY && !stack.state.isLowCut && stack.isExactly(partsOf('a', 'drums', 'music', 'vocals')) },
      ],
      praise: 'Mit dem Regler wurde auch die Bassdrum dünn. Mit dem Stem fehlt nur der Bass, und sie drückt weiter.',
    },
    {
      name: 'gedraenge', title: 'Acht Teile sind zu viel', setup: { parts: parts.map(({ id }) => id) }, actions: [],
      text: `Jetzt steckt „${titleB}“ mit auf dem Turm, im selben Tempo. Alles auf einmal wackelt: Zwei Bässe brummen gegeneinander, zwei Stimmen reden durcheinander.`,
      goals: [{
        text: 'Nimm Teile weg, bis nur noch ein Bass und ein Gesang da sind. Beide Songs sollen zu hören bleiben.', point: null,
        isMet: ({ stack, heard }) => heard >= BRIEFLY && stack.count('bass') === 1 && stack.count('vocals') === 1
          && songs.every(({ side }) => partsOf(side).some(stack.has)),
      }],
      praise: 'Ein Bass, eine Stimme: Mit dieser Faustregel steht der Turm fast immer. Zwei Schlagzeuge vertragen sich, solange der Takt stimmt.',
    },
    {
      name: 'mashup', title: 'Ein fremder Kopf', setup: {}, actions: [],
      text: 'Die Teile passen auch über Kreuz. Der Gesang des einen Songs auf der Musik des anderen: Das nennt man Mashup.',
      goals: [
        { text: `Setz den Kopf von „${titleA}“ auf den Körper von „${titleB}“.`, point: null, isMet: hears([...partsOf('a', 'vocals'), ...partsOf('b', ...INSTRUMENTAL)], LONGER) },
        { text: 'Und jetzt umgekehrt.', point: null, isMet: hears([...partsOf('b', 'vocals'), ...partsOf('a', ...INSTRUMENTAL)], LONGER) },
      ],
      praise: 'Das klappt, weil Tempo und Tonart passen. 8A und 9A sind Nachbarn auf der Uhr aus Station 7. Bei fremden Tonarten rettet dich auch kein Stem.',
    },
    {
      name: 'umbau', title: 'Umbau im Laufen', setup: { isSwapping: true }, actions: [],
      text: 'So wird daraus ein Übergang. Tippst du ein Teil an, tauscht es auf der nächsten Eins mit seinem Gegenüber. Danach gönnt dir der Turm zwei Takte Ruhe.',
      goals: [{ text: 'Tausch alle vier Teile aus, eins nach dem andern.', point: null, isMet: hears(partsOf('b')) }],
      praise: `Aus „${titleA}“ ist „${titleB}“ geworden, und der Turm stand die ganze Zeit. Probier auch andere Reihenfolgen: Womit fängt es am unauffälligsten an?`,
    },
  ];

  const freePlay = {
    title: 'Freier Baukasten', setup: {}, actions: ['lows', 'real', 'swapping', 'clear'],
    text: 'Zwei Songs, acht Teile, 255 mögliche Türme. Nicht jeder ist schön, aber manche überraschen.',
  };

  Object.assign(window.Studio, { tourSteps: steps, freePlay });
})();
