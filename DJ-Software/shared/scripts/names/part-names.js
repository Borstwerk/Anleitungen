/*
 * Die Teile des Pults und ihre Namen in den Programmen, in der Reihenfolge von `djPrograms`.
 * `null` heißt: in den gelesenen Quellen nicht gefunden. Quellen stehen im README von „Pult“.
 */
(() => {
  'use strict';

  const parts = [
    { label: 'Start', use: 'Startet und hält den Song an.', names: ['PLAY/PAUSE', 'Play', 'Symbol für Start und Pause im JOG panel', 'Play', 'Play/Pause', 'Play/Pause'] },
    { label: 'Platte', use: 'Zum Scratchen, Anschieben und Bremsen.', names: ['JOG WHEEL', 'Jog wheel', 'JOG panel', 'Virtual Deck', null, 'Vinyl Widget'] },
    { label: 'Lautstärke', use: 'Der Schieber für ein Deck.', names: ['VOLUME FADER', 'Channel fader', 'Channel fader', 'Volume Upfader', 'Channel fader', 'Line fader'] },
    { label: 'Klang', use: 'Höhen, Mitten und Tiefen getrennt.', names: ['HIGH, MID, LOW', 'HIGH, MID, LOW', 'HIGH, MID, LOW', 'Hi, Mid, Low in Serato Play', 'HI, MID, LOW', 'High, Mid, Low'] },
    { label: 'Filter', use: 'Dumpf nach links, dünn nach rechts.', names: ['FILTER', 'FILTER', 'SOUND COLOR FX', 'Channel FX in Serato Play', 'Mixer FX', 'Quick Effect'] },
    { label: 'Crossfader', use: 'Blendet zwischen den Decks.', names: ['CROSSFADER', 'Crossfader', 'Crossfader', 'Practice Crossfader', 'Crossfader', 'Crossfader'] },
    { label: 'Tempo', use: 'Macht einen Song schneller oder langsamer.', names: ['PITCH SLIDER', 'Schieber neben SYNC', '+ und − im JOG panel', 'BPM and Pitch Slider box', 'Tempo fader', 'Pitch/Rate slider'] },
    { label: 'Sync', use: 'Gleicht Tempo und Schlag an das andere Deck an.', names: ['SYNC', 'SYNC', 'BEAT SYNC', 'Sync', 'SYNC', 'SYNC'] },
    { label: 'Vorhören', use: 'Der nächste Song im Kopfhörer, bevor ihn alle hören. Fehlt an diesem Pult.', names: ['PFL', null, 'CUE im Mixer panel', 'Kopfhörerknopf in Serato Play', 'CUE im Mixer', 'PFL/Headphone'] },
  ];

  /** Was im jeweiligen Programm anders ist als an diesem Pult. */
  const remarks = {
    virtualdj: 'Die Klangknöpfe können statt Höhen, Mitten und Tiefen auch Gesang, Instrumente und Beat regeln. Ein Klick auf ihre Beschriftung wechselt zurück.',
    djay: 'Ein Menü über den Klangknöpfen schaltet zwischen EQ und Neural Mix um. Mit Neural Mix regeln sie Gesang, Harmonien und Drums.',
    rekordbox: 'Mixer und JOG panel gibt es im PERFORMANCE mode. Welche Funktionen du dort hast, hängt von deinem Abo und vom angeschlossenen Gerät ab.',
    serato: 'Ohne angeschlossenes Gerät hilft der Practice mode mit Lautstärke, Tempo und Crossfader. Klangknöpfe und Filter bringt erst die Erweiterung Serato Play mit.',
    traktor: 'Neben HI, MID und LOW sitzen Kill-Knöpfe, die einen Bereich sofort ganz wegnehmen. Der Filter gehört zu den Mixer FX und braucht einen Klick zum Einschalten.',
    mixxx: 'Der Tempo-Schieber läuft andersherum: nach unten wird es schneller. Mit den Tasten G und H bewegst du den Crossfader.',
  };

  Object.assign(window.Studio, { partNames: parts, partRemarks: remarks });
})();
