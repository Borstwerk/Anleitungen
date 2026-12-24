/*
 * Alles rund ums Tempo und wie es in den Programmen heißt, in der Reihenfolge von `djPrograms`.
 * `null` heißt: in den gelesenen Quellen nicht gefunden. Quellen stehen im README von „Tempo“.
 */
(() => {
  'use strict';

  const names = [
    { label: 'Tempo', use: 'Macht den Song dauerhaft schneller oder langsamer.', names: ['PITCH SLIDER', 'Tempo slider', '+ und − neben der BPM-Zahl', 'BPM and Pitch Slider box', 'Tempo fader', 'Pitch/Rate slider'] },
    { label: 'Regelweg', use: 'Wie weit der Schieber reicht. Kleiner heißt feiner.', names: ['Pitch Range', 'Settings > Decks > Tempo range', 'TEMPO RANGE', 'Pitch Range', 'Preferences > Set Tempo Range To', 'Preferences > Decks'] },
    { label: 'Anschieben', use: 'Nur solange du drückst, danach gilt das alte Tempo.', names: ['Pitch Bend, + und −', 'Über der Wellenform nach links oder rechts scrollen', 'Pitch Bend', 'Bend/Nudge, + und −', 'Tempo bend buttons', 'Temporary Pitch/Rate buttons (Nudge)'] },
    { label: 'Sync', use: 'Gleicht das Tempo an und rückt meist auch die Schläge zusammen.', names: ['SYNC', 'SYNC', 'BEAT SYNC', 'Sync', 'SYNC', 'SYNC'] },
    { label: 'Nur Tempo', use: 'Sync ohne Zusammenrücken, gut zum Üben.', names: [null, 'Sync Mode: BPM Only', null, 'Tempo Sync', 'TempoSync', 'Sync Lock ohne QUANTIZE'] },
    { label: 'Taktgeber', use: 'Das Deck, nach dem sich die anderen richten.', names: [null, 'Das jeweils andere Deck', 'MASTER', null, 'MASTER', 'Sync Leader, Kronensymbol'] },
    { label: 'Tonhöhe halten', use: 'Sonst klingt ein schneller gestellter Song auch höher.', names: ['masterTempo in den Optionen', 'Key lock, Notensymbol', 'MT (Master Tempo)', 'Key Lock', 'Key Lock', 'Keylock'] },
    { label: 'Abstand sehen', use: 'Zeigt, ob die Schläge übereinander liegen.', names: [null, 'Gelbe Taktlinien der Wellenformen', null, 'Beat Matching Display', 'Phase meter', null] },
  ];

  /** Was im jeweiligen Programm anders ist, als man erwartet. */
  const remarks = {
    virtualdj: '„Auto Match BPM“ gleicht das Tempo schon beim Laden an. Schalte es zum Üben unter „Deck Options“ aus, sonst gibt es nichts zu tun.',
    djay: 'Sync hat vier Stufen: BPM Only, Beat, Bar und Phrase. Wer am synchronisierten Deck selbst das Tempo verstellt, schaltet Sync dort ab.',
    rekordbox: 'Sync richtet sich nach dem Deck, das als MASTER markiert ist. Ohne analysiertes Beatgrid geht es nicht.',
    serato: 'In den Einstellungen gibt es zwei Arten: „Simple Sync“ kommt ohne Beatgrid aus, „Smart Sync“ braucht eins. Schiebst du von Hand nach, bleibt nur noch das Tempo gleich.',
    traktor: 'Mit TempoSync darfst du die Schläge selbst verschieben, dann leuchtet SYNC nur noch schwach. BeatSync hält sie fest zusammen.',
    mixxx: 'Der Schieber läuft andersherum: nach unten wird es schneller. Halte SYNC gedrückt für den dauerhaften „Sync Lock“. Die Schläge rückt erst QUANTIZE zusammen.',
  };

  Object.assign(window.Studio, { tempoNames: names, tempoRemarks: remarks });
})();
