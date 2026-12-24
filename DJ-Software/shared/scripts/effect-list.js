/*
 * Die Effekte des Pults: was man hört, wann man sie nimmt und wie sie in den Programmen heißen.
 * `names` stehen in der Reihenfolge von `djPrograms`. `null` heißt: in den gelesenen Quellen nicht gefunden.
 * `pad` ist die kurze Fassung für die Tasten am Pult. Quellen und Einschränkungen stehen im README.
 */
(() => {
  'use strict';

  /** `kind`: 'hold' bleibt an, bis du ihn ausschaltest, 'loop' wiederholt ein Stück, 'end' stoppt das Deck. */
  const effects = [
    { name: 'echo', label: 'Echo', kind: 'hold', sound: 'Der Klang wiederholt sich im Takt und wird dabei leiser.', use: 'Zum Aussteigen: Echo an, Lautstärke runter. Der letzte Schlag klingt weiter.', names: ['Echo', 'Echo', 'ECHO', 'Echo', 'Delay', 'Echo'] },
    { name: 'reverb', label: 'Hall', kind: 'hold', sound: 'Als stünde die Anlage in einer großen Halle.', use: 'Vor einem Drop langsam aufdrehen, auf der Eins ausschalten.', names: ['Reverb', 'Reverb', 'REVERB', 'Reverb', 'Reverb', 'Reverb'] },
    { name: 'flanger', label: 'Flanger', kind: 'hold', sound: 'Rauscht auf und ab wie ein vorbeifliegender Düsenjet.', use: 'Über Hi-Hats und Becken, wenn acht Takte lang wenig passiert.', names: ['Flanger', 'Flanger', 'FLANGER', 'Flanger', 'Flanger', 'Flanger'] },
    { name: 'phaser', label: 'Phaser', kind: 'hold', sound: 'Weicher als der Flanger, der Klang dreht sich in sich.', use: 'Über Flächen und Akkorde. Auf Drums allein hörst du ihn kaum.', names: ['Phaser', 'Phaser', 'PHASER', 'Phaser', 'Phaser', 'Phaser'] },
    { name: 'crusher', label: 'Crusher', pad: 'Crush', kind: 'hold', sound: 'Kratzig und grob wie eine alte Spielkonsole.', use: 'Kurz, als Farbe vor einem Wechsel. Dauerhaft strengt er an.', names: [null, 'Bit crusher', null, 'Bitcrush', 'Digital LoFi', 'BitCrusher'] },
    { name: 'gate', label: 'Gate', kind: 'hold', sound: 'Zerhackt den Klang im Takt in kleine Stücke.', use: 'Macht aus einer langen Fläche einen Rhythmus.', names: [null, 'Gate', 'TRANS', 'Transform', 'Gater', 'Tremolo'] },
    { name: 'roll', label: 'Roll', kind: 'loop', sound: 'Ein kurzes Stück wiederholt sich, darunter läuft der Song unhörbar weiter.', use: 'Einen Schlag vor der Eins an, auf der Eins aus. Du landest genau richtig.', names: ['Loop Roll', 'Loop Roll', 'ROLL', 'Repeater', 'Beatmasher 2', 'Loop-Roll'] },
    { name: 'brake', label: 'Bremse', kind: 'end', sound: 'Die Platte wird langsamer und tiefer, bis sie steht.', use: 'Für einen harten Schnitt: bremsen, kurze Stille, neuer Song.', names: ['Brake', null, 'VINYL BRAKE', 'Braker', 'Turntable FX, BRK', null] },
    { name: 'backspin', label: 'Rückspulen', pad: 'Zurück', kind: 'end', sound: 'Die Platte wird mit Schwung nach hinten gerissen.', use: 'Genau auf die Eins, während der neue Song einsetzt. Einmal am Abend reicht.', names: ['Backspin', null, 'BACK SPIN', 'Backspin', 'Turntable FX, REW', null] },
  ];

  const beatChoices = [
    { name: 'quarter', beats: 0.25, short: '¼', label: '¼ Schlag' },
    { name: 'half', beats: 0.5, short: '½', label: '½ Schlag' },
    { name: 'dotted', beats: 0.75, short: '¾', label: '¾ Schlag' },
    { name: 'whole', beats: 1, short: '1', label: '1 Schlag' },
  ];

  Object.assign(window.Studio, { djEffects: effects, beatChoices });
})();
