/*
 * Der Rundgang um die Kiste in sieben Schritten. `setup` stellt her, was der Schritt voraussetzt.
 * `actions`: Knöpfe, die dazugehören. `isMet` bekommt { crate, memory }.
 */
(() => {
  'use strict';

  const BEFORE = { isAnalyzed: false };
  const READY = { isAnalyzed: true, isFixed: true };
  const WARM_UP = 110; // BPM

  const isServed = ({ crate }) => crate.state.request?.seconds > 0;

  const steps = [
    {
      name: 'haufen', title: 'Der Haufen', setup: BEFORE, actions: [],
      text: 'So sieht es nach dem ersten Herunterladen aus: zwölf Songs, keine Ordnung. Ein Titel verrät dir weder Tempo noch Tonart.',
      goals: [{ text: 'Tippe drei Songs an und hör hinein.', point: 'cover', isMet: ({ crate }) => crate.state.heard.size >= 3 }],
      praise: 'Zwölf Songs kannst du dir merken. Bei dreihundert wird es schwierig.',
    },
    {
      name: 'wunsch', title: 'Der erste Wunsch', setup: BEFORE, actions: [],
      request: { name: 'first', text: 'Ich will was ganz Langsames! Unter 90 BPM.', low: 0, high: 90 },
      text: 'Ein Gast steht am Regal, und der laufende Song ist bald zu Ende. BPM heißt „Schläge pro Minute“. Such ihm etwas, die Uhr läuft.',
      goals: [{ text: 'Finde einen Song unter 90 BPM.', point: 'guest', isMet: isServed }],
      praise: 'Geschafft, aber nur mit Durchhören. Merk dir die Zeit, wir kommen darauf zurück.',
    },
    {
      name: 'tippen', title: 'Tempo mittippen', setup: BEFORE, actions: ['tap'],
      text: 'So findest du das Tempo selbst: Such dir einen Song aus und tippe im Takt der Bassdrum auf „Tap“.',
      goals: [
        { text: 'Such dir einen Song aus.', point: 'cover', isMet: ({ crate }) => Boolean(crate.state.selected) && crate.state.heard.size > 0 },
        { text: 'Tippe mindestens acht Schläge mit.', point: 'tap', isMet: ({ crate }) => crate.isTapRight() },
      ],
      praise: 'Genau so zählt auch dein Programm, nur ohne müde Finger. Ob du jeden oder jeden zweiten Schlag tippst, ist Ansichtssache. Darüber stolpern auch Programme.',
    },
    {
      name: 'analyse', title: 'Die Analyse', setup: BEFORE, actions: ['analyze'],
      text: 'Dein Programm hört jeden Song einmal durch. Danach stehen Tempo und Tonart dabei. Die Tonart gibt es oft als Zahl mit Buchstabe, das wird in Station 7 wichtig.',
      goals: [{ text: 'Drück auf „Analyse“.', point: 'analyze', isMet: ({ crate, isScanning }) => crate.state.isAnalyzed && !isScanning }],
      praise: 'Zwölf Songs, zwölf Zettel. In echt dauert das je nach Menge ein paar Minuten bis Stunden, also mach es nie erst auf der Party.',
    },
    {
      name: 'fehler', title: 'Der Messfehler', setup: { isAnalyzed: true }, actions: ['half', 'double'],
      text: 'Ein Zettel lügt. Einer der zwölf Songs läuft doppelt so schnell, wie die Analyse meint. Tipp: Hör dir die Songs an, die angeblich langsam sind.',
      goals: [{
        text: 'Finde ihn und drück auf „×2“.', point: null,
        isMet: ({ crate }) => crate.songs.every(({ name, tempo, measured }) => !measured || crate.state.tempos[name] === tempo),
      }],
      praise: 'Drum & Bass mit 174 wird gern als 87 gelesen. Umgekehrt landet langsamer Hip-Hop oft beim Doppelten. Ein kurzer Blick lohnt sich.',
    },
    {
      name: 'sortieren', title: 'Sortieren', setup: READY, actions: ['tempo', 'key', 'title'],
      text: 'Jetzt darf sortiert werden. Beim Auflegen ist das Tempo am nützlichsten, denn der nächste Song sollte in der Nähe liegen.',
      goals: [
        { text: 'Sortiere nach BPM.', point: 'tempo', isMet: ({ crate }) => crate.state.sorting === 'tempo' },
        {
          text: 'Der Gast ist wieder da. Such etwas zwischen 122 und 130 BPM.', point: 'guest', isMet: isServed,
          request: { name: 'second', text: 'Jetzt was zum Tanzen! Zwischen 122 und 130.', low: 122, high: 130 },
        },
      ],
      praise: 'Einmal hinschauen statt zwölfmal hinhören. Deshalb analysiert und sortiert man vorher.',
    },
    {
      name: 'liste', title: 'Die Liste', setup: { ...READY, sorting: 'tempo' }, actions: ['list'],
      text: 'Für einen Abend suchst du vorher aus. Eine Liste merkt sich nur, welche Songs dazugehören. Die Platten bleiben im Regal, und dieselbe darf in viele Listen.',
      goals: [{
        text: `Leg vier Songs unter ${WARM_UP} BPM in die Liste „Warmwerden“.`, point: 'list',
        isMet: ({ crate }) => crate.state.list.length === crate.LIST_SIZE && crate.state.list.every((name) => crate.songOf(name).tempo < WARM_UP),
      }],
      praise: 'Deine erste Liste. Mach dir lieber fünf kleine als eine riesige: Warmwerden, Tanzen, Höhepunkt, Ausklang, Wünsche.',
    },
  ];

  const freePlay = {
    title: 'Aufgeräumt', setup: { ...READY, sorting: 'tempo' }, actions: ['tempo', 'key', 'title', 'list'],
    text: 'Sortiere um, hör hinein, bau eine eigene Liste. Nach Tonart sortiert stehen Songs nebeneinander, die oft gut zusammenklingen.',
  };

  Object.assign(window.Studio, { tourSteps: steps, freePlay, WARM_UP });
})();
