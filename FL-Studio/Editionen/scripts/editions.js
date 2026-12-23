/*
 * Die vier Editionen von klein nach groß und was jede dazubringt. Jede enthält alles aus den kleineren,
 * deshalb steht jedes Plugin nur bei der ersten Edition, die es hat. Quelle: Editionstabelle im Handbuch.
 */
(() => {
  'use strict';

  /** `part` ist das, was die Puppe im Song übernimmt. */
  const editions = [
    {
      id: 'F', name: 'Fruity', part: 'Beat, Bass und Akkorde',
      text: 'Step-Sequencer, Piano Roll, Mixer und Automation sind komplett. Du kannst aber nichts aufnehmen und höchstens acht Audio-Clips in die Playlist legen.',
      counts: { instruments: 23, effects: 53, editors: 0 }, recording: 'nein', clips: 'höchstens 8', stems: 'nein',
    },
    {
      id: 'P', name: 'Producer', part: 'die Stimme',
      text: 'Ab hier nimmst du auf, legst beliebig viele Audio-Clips in den Song und trennst fertige Songs in vier Spuren.',
      counts: { instruments: 27, effects: 61, editors: 2 }, recording: 'ja', clips: 'unbegrenzt', stems: '4 Spuren',
    },
    {
      id: 'S', name: 'Signature', part: 'das Stottern',
      text: 'Alles aus Producer, dazu neun Plugins: vor allem NewTone für einzelne Gesangstöne, Gross Beat zum Stottern und Hardcore für Gitarren.',
      counts: { instruments: 29, effects: 66, editors: 3 }, recording: 'ja', clips: 'unbegrenzt', stems: '4 Spuren',
    },
    {
      id: 'A', name: 'All Plugins', part: 'der Chor',
      text: 'Dazu zehn Instrumente und sieben Effekte. Songs trennst du in sechs Spuren, Gitarre und Klavier kommen einzeln heraus.',
      counts: { instruments: 39, effects: 73, editors: 3 }, recording: 'ja', clips: 'unbegrenzt', stems: '6 Spuren',
    },
  ];

  /** Was gegenüber der nächstkleineren Edition dazukommt: Überschrift, dann Name und Zweck. */
  const additions = {
    P: [
      ['Audio', [
        ['Aufnahme', 'Mikrofon oder Instrument direkt in die Playlist'],
        ['Stem-Trennung', 'Gesang, Drums, Bass und Rest einzeln'],
        ['Audio Logger', 'hört mit, falls du die Aufnahme vergessen hast'],
        ['Edison', 'schneiden und entrauschen'],
        ['Newtime', 'Timing geraderücken'],
      ]],
      ['Effekte', [
        ['Pitcher', 'Autotune'], ['Vocodex', 'großer Vocoder'], ['Maximus', 'Mastering in drei Bändern'], ['Pressure', 'Kompressor mit elf Charakteren'],
        ['Hyper Chorus', ''], ['Multiband Delay', ''], ['Frequency Shifter', ''], ['Spreader', ''],
      ]],
      ['Instrumente', [
        ['Slicex', 'Aufnahmen in spielbare Stücke zerlegen'], ['Sytrus', 'Synthesizer mit sechs Operatoren'], ['Kepler', 'Synthesizer nach dem Roland JUNO-6'], ['SoundFont Player', 'spielt SF2-Dateien'],
      ]],
    ],
    S: [
      ['Audio und Bild', [
        ['NewTone', 'einzelne gesungene Töne verschieben'], ['Fruity Video Player', 'Video zum Song laufen lassen'],
      ]],
      ['Effekte', [
        ['Gross Beat', 'stottern, bremsen, halbe Geschwindigkeit'], ['Hardcore', 'elf Effekte für Gitarre'], ['Low Lifter', 'Bass für kleine Lautsprecher'],
        ['Vintage Chorus', ''], ['Vintage Phaser', ''],
      ]],
      ['Instrumente', [
        ['Harmless', 'additiver Synthesizer'], ['DirectWave', 'volle Version, baut Instrumente aus Samples'],
      ]],
    ],
    A: [
      ['Audio', [['Stem-Trennung in 6 Spuren', 'dazu Gitarre und Klavier einzeln']]],
      ['Effekte', [
        ['PitchHiker', 'Autotune mit Harmonien und Formanten'], ['Pitch Shifter', 'höher oder tiefer'], ['LuxeVerb', 'Hall'], ['Emphasis', 'Limiter fürs Mastering'],
        ['Transient Processor', 'Anschläge schärfen'], ['Transmitter', 'Anschlag und Ausklang getrennt bearbeiten'], ['Transporter', 'Stücke automatisch wiederholen'],
      ]],
      ['Instrumente', [
        ['Harmor', ''], ['Sakura', ''], ['Sawer', ''], ['Transistor Bass', ''], ['PoiZone', ''], ['Toxic Biohazard', ''], ['Morphine', ''], ['Ogun', ''], ['Drumaxx', ''], ['Kepler Exo', ''],
      ]],
    ],
  };

  const rankOf = (id) => editions.findIndex((edition) => edition.id === id);

  Object.assign(window.Studio, { editions, editionAdditions: additions, rankOf });
})();
