/*
 * Cues und Loops in sieben Schritten. `setup` stellt den Song auf, siehe `DEFAULTS` in walk.js.
 * `controls` nennt die Tasten. Ziele bekommen { walk, memory }, `hurdle` nennt, was vor dem Ziel noch fehlt oder schiefging.
 */
(() => {
  'use strict';

  const CLIMAX = 64; // hier beginnt der Höhepunkt
  const GHOST_LEAD = 8; // Schläge, so weit soll der Geist voraus sein
  const B_READY = 16; // so lange braucht B, bis A gehen darf

  const running = ({ walk }) => walk.isRunning('a');
  const needsStart = (walk) => (walk.isRunning('a') ? null : { text: 'Drück auf Start, damit die Figur läuft.', point: 'a' });
  const needsLoop = (walk) => needsStart(walk) ?? (walk.loop ? null : { text: 'Der Loop ist aus. Schalt ihn noch einmal ein.', point: 'loop' });
  const jumpedTo = (flag) => ({ walk }) => walk.lastJump?.flag === flag;

  function isFlagWrong(walk) {
    const distance = Math.round(Math.abs((walk.flags[1] ?? CLIMAX) - CLIMAX));
    if (distance < 2) return null;
    return { text: `Die Fahne steckt ${distance} Schläge daneben. „Noch mal von vorn“ räumt sie weg.`, point: null };
  }

  const isLucky = (walk) => (walk.lastJump && !walk.lastJump.isCrooked
    ? { text: 'Glück gehabt, das lag zufällig im Takt. Spring noch einmal.', point: 'flag1' } : null);

  const isPastClimax = (walk) => (!walk.loop && walk.beatOf('a') > CLIMAX - 1
    ? { text: 'Der Höhepunkt ist schon da. Fang noch mal von vorn an und drück früher auf Loop.', point: null } : null);

  const isTooLate = (walk) => (walk.isOver ? { text: 'A ist zu Ende, bevor B so weit war. Fang noch mal von vorn an.', point: null } : null);

  const isLoopTooSoon = (walk) => (walk.loop && walk.ghostBeat === null
    ? { text: 'Mach den Loop erst wieder aus. Slip muss vorher an sein.', point: 'loop' } : null);

  function keepsTurning(walk) {
    if (!walk.isRunning('b')) return { text: 'Song B steht. Starte ihn wieder.', point: 'b' };
    if (walk.beatOf('b') >= B_READY) return null;
    if (!walk.loop) return { text: 'Zu früh, A läuft gleich aus. Schnell den Loop wieder an!', point: 'loop' };
    return { text: 'Lass A kreisen, bis B in der oberen Zeile bei Takt 5 ankommt.', point: null };
  }

  const steps = [
    {
      name: 'startplatz', title: 'Zurück auf Los', setup: { a: CLIMAX }, controls: ['a', 'cue'],
      text: 'Dein Song liegt als Spielbrett da. Ein Feld ist ein Schlag, eine Zeile ein Teil mit acht Takten. Die Figur zeigt, was du gerade hörst.',
      goals: [
        {
          text: 'Die Figur steht vor dem Höhepunkt. Drück CUE, dann ist hier dein „Los“.', point: 'cue',
          hurdle: (walk) => (walk.isRunning('a') && walk.cue === null ? { text: 'Halt die Figur erst an. Nur im Stand setzt CUE den Startplatz.', point: 'a' } : null),
          isMet: ({ walk }) => walk.cue !== null,
        },
        { text: 'Lass sie loslaufen.', point: 'a', isMet: ({ walk }) => walk.isRunning('a') && walk.beatOf('a') > walk.cue + 3 },
        { text: 'Drück CUE, während sie läuft.', point: 'cue', isMet: ({ walk }) => !walk.isRunning('a') && walk.beatOf('a') === walk.cue },
      ],
      praise: 'Zurück auf Los, und Ruhe ist auch. So übst du einen Start zehnmal hintereinander, ohne die Stelle neu zu suchen.',
    },
    {
      name: 'fahne', title: 'Fahnen stecken', setup: { a: 48 }, controls: ['a', 'flag1', 'retry'],
      text: 'Ein Startplatz reicht selten. Mit Hot Cues steckst du Fahnen ins Brett. Der erste Druck setzt die Fahne, jeder weitere springt dorthin.',
      goals: [
        { text: 'Lass die Figur loslaufen.', point: 'a', isMet: running },
        {
          text: 'Drück Fahne 1, sobald der Höhepunkt beginnt. Das ist die dritte Zeile.', point: 'flag1', hurdle: needsStart,
          isMet: ({ walk }) => walk.flags[1] !== undefined,
        },
        { text: 'Lass sie ein paar Takte laufen und drück Fahne 1 noch einmal.', point: 'flag1', hurdle: (walk) => isFlagWrong(walk) ?? needsStart(walk), isMet: jumpedTo(1) },
      ],
      praise: 'Ein Druck, und der Höhepunkt ist wieder da. Dein Programm merkt sich die Fahnen zusammen mit dem Song.',
    },
    {
      name: 'magnet', title: 'Der Magnet', setup: { a: 36, flags: { 1: 80.45 }, isQuantized: false }, controls: ['a', 'flag1', 'flag2', 'magnet', 'retry'],
      text: 'Fahne 1 steht schief, zwischen zwei Feldern. Jemand hat sie ohne Quantize gesteckt. Hör dir an, was dann passiert.',
      goals: [
        { text: 'Lass die Figur loslaufen.', point: 'a', isMet: running },
        { text: 'Spring zu Fahne 1 und hör genau hin.', point: 'flag1', hurdle: (walk) => needsStart(walk) ?? isLucky(walk), isMet: jumpedTo(1) },
        { text: 'Der Takt ist gestolpert. Schalte den Magneten ein, die Taste Q.', point: 'magnet', isMet: ({ walk }) => walk.isQuantized },
        { text: 'Steck Fahne 2, wohin du willst. Diesmal rastet sie ein.', point: 'flag2', hurdle: needsStart, isMet: ({ walk }) => walk.flags[2] !== undefined },
        { text: 'Lauf ein Stück weiter und spring zu Fahne 2.', point: 'flag2', hurdle: needsStart, isMet: jumpedTo(2) },
      ],
      praise: 'Kein Stolpern mehr. Mit Quantize landen Fahnen, Sprünge und Loops genau auf dem Schlag. Voraussetzung ist ein gerades Taktraster.',
    },
    {
      name: 'loop', title: 'Im Kreis laufen', setup: { a: 68 }, controls: ['a', 'loop'],
      text: 'Ein Loop zäunt ein Stück Song ein. Die Figur läuft darin im Kreis, bis du den Zaun wieder aufmachst.',
      goals: [
        { text: 'Lass die Figur loslaufen.', point: 'a', isMet: running },
        { text: 'Drück auf Loop.', point: 'loop', hurdle: needsStart, isMet: ({ walk }) => walk.loop !== null },
        { text: 'Lass sie dreimal zurückspringen. Hörst du die Naht?', point: null, hurdle: needsLoop, isMet: ({ walk }) => walk.rounds >= 3 },
        { text: 'Mach den Zaun wieder auf.', point: 'loop', isMet: ({ walk }) => walk.isRunning('a') && !walk.loop },
      ],
      praise: 'Vier Schläge sind ein ganzer Takt, deshalb hört man keine Naht. Nach dem Loop geht es genau dort weiter, wo die Figur gerade ist.',
    },
    {
      name: 'enger', title: 'Enger drehen', setup: { a: 46, flags: { 1: CLIMAX } }, controls: ['a', 'half', 'loop', 'double', 'flag1', 'retry'],
      text: 'Halbierst du einen Loop, wiederholt er sich doppelt so schnell. Das klingt wie eine gespannte Feder. Mit einer Fahne lässt du sie los.',
      goals: [
        { text: 'Lass die Figur loslaufen.', point: 'a', isMet: running },
        { text: 'Drück auf Loop, bevor der Höhepunkt kommt.', point: 'loop', hurdle: (walk) => needsStart(walk) ?? isPastClimax(walk), isMet: ({ walk }) => walk.loop !== null },
        { text: 'Halbiere ihn zweimal, bis nur ein Schlag übrig ist.', point: 'half', hurdle: needsLoop, isMet: ({ walk }) => walk.loopSize === 1 },
        // Der Sprung beendet den Loop, danach darf er nicht mehr verlangt werden.
        { text: 'Und jetzt: Fahne 1!', point: 'flag1', hurdle: (walk) => (walk.lastJump ? null : needsLoop(walk)), isMet: jumpedTo(1) },
      ],
      praise: 'Spannung aufbauen und im Höhepunkt landen, das funktioniert auf jeder Tanzfläche. Der Sprung hat den Loop gleich mit beendet.',
    },
    {
      name: 'geist', title: 'Der Geist', setup: { a: 66, loopSize: 2 }, controls: ['a', 'slip', 'loop', 'retry'],
      text: 'Mit Slip läuft der Song unsichtbar weiter, während du im Loop spielst. Du siehst ihn als Geist. Danach bist du dort, wo du ohne Loop wärst.',
      goals: [
        { text: 'Lass die Figur loslaufen.', point: 'a', isMet: running },
        { text: 'Schalte Slip ein.', point: 'slip', hurdle: (walk) => needsStart(walk) ?? isLoopTooSoon(walk), isMet: ({ walk }) => walk.isSlipping },
        { text: 'Drück auf Loop und schau dem Geist nach.', point: 'loop', hurdle: (walk) => needsStart(walk) ?? isLoopTooSoon(walk), isMet: ({ walk }) => walk.ghostBeat !== null },
        {
          text: 'Warte, bis er zwei Takte Vorsprung hat.', point: null, hurdle: needsLoop,
          isMet: ({ walk }) => walk.ghostBeat - walk.beatOf('a') >= GHOST_LEAD,
        },
        { text: 'Schalte den Loop aus.', point: 'loop', isMet: ({ walk }) => walk.isRunning('a') && !walk.loop },
      ],
      praise: 'Die Figur ist zu ihrem Geist gesprungen. Der Song ist so lang wie vorher, und jeder Teil kommt da, wo du ihn erwartest.',
    },
    {
      name: 'zeit', title: 'Zeit gewinnen', setup: { a: 106, loopSize: 16, low: { a: -1 } }, controls: ['a', 'loop', 'b', 'retry'],
      text: 'Song A läuft in seiner letzten Zeile, und B ist noch nicht gestartet. Ein langer Loop hält A am Leben. Den Bass von A haben wir schon rausgedreht.',
      goals: [
        { text: 'Starte Song A.', point: 'a', isMet: running },
        { text: 'Schnell, drück auf Loop, bevor die Zeile zu Ende ist!', point: 'loop', hurdle: (walk) => isTooLate(walk) ?? needsStart(walk), isMet: ({ walk }) => walk.loop !== null },
        { text: 'Geschafft, A läuft im Kreis. Starte in Ruhe Song B, er beginnt oben links.', point: 'b', hurdle: (walk) => isTooLate(walk) ?? needsLoop(walk), isMet: ({ walk }) => walk.isRunning('b') },
        {
          text: 'B hat übernommen. Mach den Zaun auf, dann läuft A von selbst aus.', point: 'loop', hurdle: (walk) => isTooLate(walk) ?? keepsTurning(walk),
          isMet: ({ walk }) => !walk.loop,
        },
      ],
      praise: 'Niemand hat gemerkt, dass dir der Song ausgegangen wäre. Dieser Handgriff rettet dir irgendwann einen Abend.',
    },
  ];

  const freePlay = {
    title: 'Freies Spiel', setup: { a: 0, flags: { 1: 32, 2: CLIMAX }, low: { b: -1 } },
    controls: ['a', 'cue', 'flag1', 'flag2', 'flag3', 'flag4', 'clear', 'magnet', 'slip', 'half', 'loop', 'double', 'b', 'retry'],
    text: 'Alle Tasten sind frei. Steck Fahnen, spring herum und bau dir mit kurzen Loops einen eigenen Rhythmus.',
  };

  Object.assign(window.Studio, { tourSteps: steps, freePlay });
})();
