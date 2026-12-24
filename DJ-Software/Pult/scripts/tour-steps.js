/*
 * Der Rundgang in neun Schritten. Mit jedem Schritt kommen Teile auf das Pult und Gäste auf die Tanzfläche.
 * `needs`: Decks, die laufen müssen, damit man etwas hört. `controls`: dieselben Teile als Knöpfe und Schieber neben dem Text.
 * `goals` sind der Reihe nach dran. `isMet` bekommt { booth, heard, memory }, `memory` ist zu Beginn jedes Ziels leer.
 * `rest`: Regler, die danach genau in der Mitte einrasten.
 */
(() => {
  'use strict';

  const CENTER = 0.15; // so genau muss „Mitte“ sein
  const SCRATCH = 0.35; // Schläge in jede Richtung
  const JUMP = 8; // Schläge
  const STUMBLE_TIME = 700; // Millisekunden

  const onDeck = (deck, ...parts) => parts.map((part) => `${deck}.${part}`);
  const isCentered = (value) => Math.abs(value) < CENTER;
  const hasEffect = ({ effects, decks }, deck) => effects[deck].active.size > 0 || Boolean(decks[deck].region) || decks[deck].status === 'ending';

  /** Ein Tempowechsel verschiebt die Anzeige kurz. Erst wenn es länger holpert, ist es wirklich eins. */
  function isStumbling({ heard, memory }) {
    if (heard.mood !== 'stumble') memory.since = null;
    else memory.since ??= performance.now();
    return Boolean(memory.since) && performance.now() - memory.since > STUMBLE_TIME;
  }

  /** Zählt mit, wie weit die Hand die Platte vor und zurück gezogen hat. */
  function isScratched({ booth, memory }) {
    const deck = booth.decks.a;
    const beat = deck.beat();
    const move = deck.status === 'held' ? beat - (memory.beat ?? beat) : 0;
    // Größere Sprünge sind keine Handbewegung, sondern der Sprung vom Anfang des Songs ans Ende.
    if (Math.abs(move) < JUMP) {
      memory.back = (memory.back ?? 0) + Math.max(0, -move);
      memory.forth = (memory.forth ?? 0) + Math.max(0, move);
    }
    memory.beat = beat;
    return memory.back > SCRATCH && memory.forth > SCRATCH;
  }

  const steps = [
    {
      name: 'deck', title: 'Das Deck', guests: 1, needs: [],
      text: 'Auf einem Deck liegt ein Song, hier als Platte. Zum Auflegen brauchst du zwei. Fang mit einem an.',
      parts: onDeck('a', 'platter', 'play'),
      controls: [{ kind: 'key', deck: 'a', key: 'play' }],
      goals: [{ text: 'Drück auf Start oder tippe die Platte an.', point: 'a.play', isMet: ({ booth }) => booth.isPlaying('a') }],
      praise: 'Der erste Gast ist da. Auf dem Bildschirm läuft der Song unter der weißen Linie durch.',
    },
    {
      name: 'platte', title: 'Die Platte', guests: 2, needs: ['a'],
      text: 'Die Platte ist auch ein Griff. Halte sie fest, und der Song bleibt stehen. Zieh sie, und er folgt deiner Hand.',
      parts: [],
      controls: [{ kind: 'scratch', deck: 'a' }],
      goals: [{ text: 'Zieh die Platte vor und zurück oder drück auf „Einmal scratchen“.', point: 'a.platter', isMet: isScratched }],
      praise: 'Das war ein Scratch. Öfter brauchst du den Griff, um einen Song kurz anzuschieben oder zu bremsen.',
    },
    {
      name: 'lautstaerke', title: 'Die Lautstärke', guests: 3, needs: ['a'],
      text: 'Jedes Deck hat einen eigenen Schieber. Oben ist der Song ganz da, unten ist er weg.',
      parts: onDeck('a', 'fader'),
      controls: [{ kind: 'slider', deck: 'a', control: 'fader' }],
      goals: [
        { text: 'Zieh den Schieber ganz nach unten.', point: 'a.fader', isMet: ({ booth }) => booth.scene.a.fader < 0.08 },
        { text: 'Und wieder ganz nach oben.', point: 'a.fader', isMet: ({ booth }) => booth.scene.a.fader > 0.95 },
      ],
      praise: 'So kommt später jeder neue Song dazu: Schieber unten, Song starten, langsam hochziehen.',
    },
    {
      name: 'klang', title: 'Der Klang', guests: 4, needs: ['a'],
      text: 'Drei Knöpfe teilen den Song auf. In den Tiefen liegen Bassdrum und Bass, in den Mitten Akkorde und Melodie, in den Höhen Becken und Hi-Hat.',
      parts: onDeck('a', 'high', 'mid', 'low'),
      controls: ['high', 'mid', 'low'].map((control) => ({ kind: 'slider', deck: 'a', control })),
      goals: [
        { text: 'Dreh die Tiefen ganz nach links.', point: 'a.low', isMet: ({ booth }) => booth.scene.a.low < -0.9 },
        { text: 'Jetzt auch die Höhen ganz nach links.', point: 'a.high', isMet: ({ booth }) => booth.scene.a.high < -0.9 },
        { text: 'Stell beide wieder in die Mitte.', point: 'a.low', isMet: ({ booth }) => isCentered(booth.scene.a.low) && isCentered(booth.scene.a.high), rest: [{ deck: 'a', control: 'low' }, { deck: 'a', control: 'high' }] },
      ],
      praise: 'Merk dir die Tiefen. An ihnen hängt fast jeder Übergang.',
    },
    {
      name: 'filter', title: 'Der Filter', guests: 6, needs: ['a'],
      text: 'Ein Knopf für eine ganze Fahrt: Nach links wird es dumpf, nach rechts dünn. In der Mitte passiert nichts.',
      parts: onDeck('a', 'filter'),
      controls: [{ kind: 'slider', deck: 'a', control: 'filter' }],
      goals: [
        { text: 'Dreh ihn weit nach links.', point: 'a.filter', isMet: ({ booth }) => booth.scene.a.filter < -0.7 },
        { text: 'Jetzt weit nach rechts.', point: 'a.filter', isMet: ({ booth }) => booth.scene.a.filter > 0.7 },
        { text: 'Und zurück in die Mitte.', point: 'a.filter', isMet: ({ booth }) => isCentered(booth.scene.a.filter), rest: [{ deck: 'a', control: 'filter' }] },
      ],
      praise: 'Langsam gedreht wirkt er am stärksten. Acht Takte sind ein guter Anfang.',
    },
    {
      name: 'zweites-deck', title: 'Das zweite Deck', guests: 7, needs: ['a'],
      text: 'Rechts liegt der nächste Song, mit denselben Reglern.',
      parts: onDeck('b', 'platter', 'play', 'fader', 'high', 'mid', 'low', 'filter'),
      controls: [{ kind: 'key', deck: 'b', key: 'play' }, { kind: 'slider', deck: 'b', control: 'low' }],
      goals: [
        { text: 'Starte Deck B und schau auf die Gäste.', point: 'b.play', isMet: ({ booth }) => booth.isPlaying('b') },
        { text: 'Dreh bei Deck B die Tiefen ganz raus.', point: 'b.low', needs: ['a', 'b'], isMet: ({ booth }) => booth.scene.b.low < -0.9 },
      ],
      praise: 'Zwei Bässe gleichzeitig dröhnen, deshalb die Hände an den Ohren. Einer reicht.',
    },
    {
      name: 'crossfader', title: 'Der Crossfader', guests: 8, needs: ['a', 'b'],
      text: 'Er blendet zwischen den beiden Decks. In der Mitte hörst du beide.',
      parts: ['cross'],
      controls: [{ kind: 'slider', deck: null, control: 'cross' }],
      goals: [
        { text: 'Schieb ihn ganz nach rechts, zu Deck B.', point: 'cross', isMet: ({ booth }) => booth.scene.cross > 0.95 },
        { text: 'Jetzt ganz nach links, zu Deck A.', point: 'cross', isMet: ({ booth }) => booth.scene.cross < -0.95 },
        { text: 'Und zurück in die Mitte.', point: 'cross', isMet: ({ booth }) => isCentered(booth.scene.cross), rest: [{ deck: null, control: 'cross' }] },
      ],
      praise: 'Wechseln kannst du mit ihm oder mit den zwei Schiebern für die Lautstärke. Manche nehmen lieber die Schieber.',
    },
    {
      name: 'tempo', title: 'Tempo und Sync', guests: 9, needs: ['a', 'b'],
      text: 'Bisher hat Sync heimlich geholfen: Beide Songs laufen gleich schnell und Schlag auf Schlag. Hör, was ohne passiert.',
      parts: [...onDeck('a', 'pitch', 'sync'), ...onDeck('b', 'pitch', 'sync')],
      controls: [{ kind: 'key', deck: 'b', key: 'sync' }, { kind: 'slider', deck: 'b', control: 'pitch' }],
      goals: [
        { text: 'Schalte Sync bei Deck B aus.', point: 'b.sync', isMet: ({ booth }) => !booth.litKeys('b').has('sync') },
        { text: 'Verschieb bei Deck B das Tempo und warte, bis die Gäste stolpern.', point: 'b.pitch', isMet: isStumbling },
        { text: 'Drück bei Deck B wieder auf Sync.', point: 'b.sync', isMet: ({ booth, heard }) => booth.litKeys('b').has('sync') && heard.mood !== 'stumble' },
      ],
      praise: 'Alles wieder zusammen. Wie das ohne Sync geht, kommt in Station 3.',
    },
    {
      name: 'tasten', title: 'Die Tasten', guests: 11, needs: ['a'],
      text: 'Zehn Tasten pro Deck. Neun sind Effekte, Loop wiederholt vier Schläge. Ausschalten geht mit derselben Taste.',
      parts: ['a', 'b'].flatMap((deck) => onDeck(deck, ...window.Studio.djEffects.map(({ name }) => name), 'loop')),
      controls: ['echo', 'gate', 'roll', 'backspin'].map((key) => ({ kind: 'key', deck: 'a', key })),
      goals: [{ text: 'Probier auf Deck A eine Taste aus.', point: 'a.echo', isMet: ({ booth }) => hasEffect(booth, 'a') }],
      praise: 'Das Pult ist komplett und der Laden voll. Alle Effekte hörst du in Station 6.',
    },
  ];

  /** Nach dem Rundgang, oder für alle, die ihn überspringen. */
  const freePlay = {
    title: 'Frei spielen', guests: 11,
    text: 'Alles steht, alles darf. Solange die Gäste tanzen, machst du es richtig. Wie es weitergeht, zeigen dir die Wegweiser.',
    controls: [{ kind: 'key', deck: 'a', key: 'play' }, { kind: 'key', deck: 'b', key: 'play' }, { kind: 'slider', deck: null, control: 'cross' }],
  };

  Object.assign(window.Studio, { tourSteps: steps, freePlay });
})();
