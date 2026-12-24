/*
 * Alles für den Übergang und wie es in den Programmen heißt, in der Reihenfolge von `djPrograms`.
 * `null` heißt: in den gelesenen Quellen nicht gefunden. Quellen stehen im README von „Uebergang“.
 */
(() => {
  'use strict';

  const names = [
    { label: 'Bass', use: 'Der Knopf, mit dem du den Bass tauschst.', names: ['LOW', 'LOW', 'LOW', 'Low in Serato Play', 'LOW', 'Low'] },
    { label: 'Bass sofort weg', use: 'Schneidet den Bass mit einem Klick oder ganz links vollständig ab.', names: [null, 'Settings > Mixer > EQ type: Isolator', null, null, 'Kill-Knopf neben LOW', 'Kill Switch neben dem Knopf'] },
    { label: 'Vorhören', use: 'Schickt ein Deck auf deinen Kopfhörer.', names: ['PFL', 'Kopfhörer unter dem Channel fader', 'CUE im Mixer panel', 'Kopfhörerknopf in Serato Play', 'CUE im Mixer', 'PFL/Headphone'] },
    { label: 'Kopfhörer mischen', use: 'Nur der nächste Song oder auch das, was alle hören.', names: ['MIX im MASTER panel', 'Cue / Mix', 'MIX im Headphones panel', 'Cue Mix', 'Headphone Cue Mix', 'Head Mix'] },
    { label: 'Wagen sehen', use: 'Zeigt, wo ein Teil des Songs anfängt.', names: [null, 'Phrase Meter', 'Phrase', null, null, 'Intro/Outro Markers'] },
    { label: 'Wagen an Wagen', use: 'Richtet nicht nur Schläge aus, sondern ganze Teile.', names: [null, 'PHRASE', null, null, null, null] },
    { label: 'Kurve', use: 'Wie schnell der Crossfader von einem Song zum anderen wechselt.', names: ['Crossfader Options: Smooth, Full, Cut, Scratch', 'Settings > Mixer > Crossfader curve', 'Preferences > Controller > Mixer', 'Drehregler unter Settings > Mixer', 'Preferences: Smooth/Sharp', 'Preferences > Mixer > Crossfader Curve'] },
    { label: 'Von selbst', use: 'Das Programm spielt die nächsten Songs allein.', names: ['Automix', 'Automix', 'Automix', 'Autoplay, ohne Überblenden', 'Cruise mode', 'Auto DJ'] },
  ];

  /** Was im jeweiligen Programm anders ist, als man erwartet. */
  const remarks = {
    virtualdj: 'Schau nach, ob unter dem Knopf wirklich LOW steht. Die erweiterten Modi regeln dort einzelne Teile des Songs, ein Klick auf die Beschriftung wechselt zurück.',
    djay: 'Mit dem EQ type „Classic“ bleibt ganz links noch etwas Bass übrig. „Isolator“ nimmt ihn vollständig weg, das ist für den Tausch praktischer.',
    rekordbox: 'Phrasen erscheinen erst, wenn du den Song mit „Phrase“ analysiert hast. Dann stehen die Teile farbig in der Wellenform.',
    serato: 'Autoplay startet nur den nächsten Song und blendet nicht über. Den Übergang machst du immer selbst.',
    traktor: 'Neben jedem Klangknopf sitzt ein Kill-Knopf. Das Handbuch beschreibt denselben Basstausch, nur sanfter: beide LOW-Knöpfe langsam gegeneinander drehen.',
    mixxx: 'Den Anfang vom Outro und das Ende vom Intro setzt du selbst als Marke. Danach siehst du, wann der nächste Song losmuss.',
  };

  Object.assign(window.Studio, { transitionNames: names, transitionRemarks: remarks });
})();
