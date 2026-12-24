/*
 * Stem-Funktionen und wie sie in den Programmen heißen, in der Reihenfolge von `djPrograms`.
 * `null` heißt: in den gelesenen Quellen nicht gefunden. Quellen stehen im README von „Stems“.
 */
(() => {
  'use strict';

  const names = [
    { label: 'Die Teile', use: 'So heißen Schlagzeug, Bass, Musik und Gesang auf den Tasten.', names: ['Drums, Bass, Melody, Vocals', 'Drums, Bass, Harmonic, Vocals', 'DRUMS, BASS, INST, VOCAL', 'Drums, Bass, Melody, Vocals', 'Drums, Bass, Other, Vocals', 'Steht in der Stem-Datei'] },
    { label: 'Eins weg', use: 'Schaltet ein einzelnes Teil stumm.', names: ['Pad-Seite STEMS', 'Lautsprecher neben dem Namen, im Neural Mix', 'ACTIVE STEM, auf MUTE gestellt', 'Stem-Pads im Stems Tab', 'Punkt neben dem Volume-Regler des Stems', 'Stem Mute'] },
    { label: 'Nur eins', use: 'Lässt ein Teil allein übrig, meist den Gesang.', names: ['EZRemix, Regler nach rechts', 'Solo, das Symbol des Stems', 'ACTIVE STEM, auf SOLO gestellt', 'Acapella und Instrumental', null, null] },
    { label: 'Stufenlos', use: 'Macht ein Teil leiser statt gleich ganz aus.', names: ['EQ-Modi EZRemix, ModernEQ und Stems', 'Pegelregler im Neural Mix', 'STEM ISO', null, 'Volume-Regler je Stem', 'Stem Volume Knob'] },
    { label: 'Effekt auf eins', use: 'Schickt zum Beispiel nur die Stimme ins Echo.', names: ['Pad-Seite Stems+FX, etwa Vocal Echo', 'Mute FX, ein Echo beim Ausschalten', 'STEM FX', 'Pad FX, etwa Vocal Echo', 'FX Send und Filter je Stem', 'Stem Quick Effect'] },
    { label: 'Vorbereiten', use: 'Zerlegt Songs schon zu Hause, damit der Rechner beim Auflegen Luft hat.', names: ['Rechtsklick auf den Song, prepare saved stems', null, null, null, 'Rechtsklick auf den Song, Generate Stems', 'Fertige Stem-Dateien laden'] },
  ];

  /** Was im jeweiligen Programm anders ist, als man erwartet. */
  const remarks = {
    virtualdj: 'Ohne starke Grafikkarte oder einen neueren Mac rät das Handbuch, Stems vorher anzulegen. Die Datei wird dabei etwa viermal so groß wie das Original.',
    djay: 'Du kannst in zwei, drei oder vier Teile zerlegen. Für ein Mashup reicht „Instrumental – Acapella“.',
    rekordbox: 'Stems musst du erst einschalten: Preferences › Extensions › STEMS. Dort wählst du auch zwischen drei und vier Teilen.',
    serato: 'Acapella und Instrumental sind immer da. Für die vier einzelnen Teile brauchst du einen angeschlossenen Controller oder Serato Play.',
    traktor: 'Traktor zerlegt vorher, nicht beim Abspielen. Das dauert ein bis zwei Drittel der Songlänge. „Other“ ist alles, was nach Abzug der anderen drei übrig bleibt.',
    mixxx: 'Mixxx zerlegt nicht selbst. Seit Version 2.6 vom Dezember 2026 spielt es fertige Stem-Dateien, die du mit einem anderen Programm erzeugst.',
  };

  Object.assign(window.Studio, { stemNames: names, stemRemarks: remarks });
})();
