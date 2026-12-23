/*
 * Alle mitgelieferten Plugins von FL Studio 2026, nach Gruppen.
 * Edition und Handbuchseite stammen aus der Editionstabelle des Handbuchs, die Beschreibungen fassen die Handbuchseiten zusammen.
 */
(() => {
  'use strict';

  /** Editionen von klein nach groß. `count` ist die Zahl der Plugins laut Handbuch. */
  const editions = [
    { key: 'F', label: 'Fruity', count: 81, text: 'Alles für den Anfang: FLEX, FPC, EQ, Kompressor, Limiter, Hall, Echo. Audio aufnehmen geht noch nicht, und in die Playlist passen höchstens acht Audio-Clips.' },
    { key: 'P', label: 'Producer', count: 95, text: 'Dazu Aufnahme und beliebig viele Audio-Clips, Edison und Newtime für Audio, Pitcher und Vocodex für Stimmen, Slicex, Sytrus und Maximus. Für Gesang und Remixe der wichtigste Schritt.' },
    { key: 'S', label: 'Signature', count: 104, text: 'Dazu Gross Beat zum Stottern, NewTone für einzelne Gesangstöne, Harmless und die Vintage-Effekte.' },
    { key: 'A', label: 'All Plugins', count: 121, text: 'Alles, unter anderem Harmor, Sakura, Transistor Bass, LuxeVerb und Pitch Shifter.' },
  ];

  /** Ein Plugin: [Name, ab Edition, was es macht, Handbuchseite]. */
  const groups = [
    {
      kind: 'instrument', title: 'Synthesizer', plugins: [
        ['3x Osc', 'F', 'Einfacher Synthesizer mit drei Oszillatoren, ideal, um Klangsynthese zu lernen.', '3x%20Osc.htm'],
        ['Autogun', 'F', 'Preset-Instrument mit der Klangerzeugung von Ogun und einer riesigen Zahl durchnummerierter Sounds.', 'Autogun.htm'],
        ['Fruity DX10', 'F', 'FM-Synthesizer mit typischem 80er-Klang.', 'Fruity%20DX10.htm'],
        ['GMS', 'F', 'Synthesizer mit drei Oszillatoren, eingebauten Effekten und EQ.', 'GMS.htm'],
        ['Harmless', 'S', 'Additiver Synthesizer, der sich wie ein klassischer Synth bedienen lässt.', 'Harmless.htm'],
        ['Harmor', 'A', 'Großer additiver Synthesizer, der auch Samples analysieren und umbauen kann.', 'Harmor.htm'],
        ['Kepler', 'P', 'Nachbau des Roland JUNO-6.', 'Kepler.htm'],
        ['Kepler Exo', 'A', 'Erweiterter Synth nach dem Vorbild von JUNO-6 und Jupiter-8, mit eingebauten Effekten.', 'Kepler%20Exo.htm'],
        ['MiniSynth', 'F', 'Kleiner Synthesizer für Bässe und Leads.', 'MiniSynth.htm'],
        ['Morphine', 'A', 'Additiver Synthesizer, der zwischen Klang-Schnappschüssen überblendet.', 'Morphine.htm'],
        ['Ogun', 'A', 'Synthesizer für metallische und schimmernde Klänge.', 'Ogun.htm'],
        ['PoiZone', 'A', 'Einfacher subtraktiver Synthesizer.', 'PoiZone.htm'],
        ['Sawer', 'A', 'Vintage-Synthesizer auf Basis von Sägezahn-Wellen.', 'Sawer.htm'],
        ['SimSynth', 'F', 'Einfacher Synthesizer im Analog-Stil.', 'SimSynth.htm'],
        ['Sytrus', 'P', 'Vielseitiger FM-Synthesizer mit sehr vielen Presets.', 'Sytrus.htm'],
        ['Toxic Biohazard', 'A', 'Synthesizer mit FM- und subtraktiver Klangerzeugung.', 'Toxic%20Biohazard.htm'],
      ],
    },
    {
      kind: 'instrument', title: 'Bass', plugins: [
        ['BooBass', 'F', 'Einfaches Bass-Instrument mit E-Bass-Charakter.', 'BooBass.htm'],
        ['Transistor Bass', 'A', 'Bass-Synth im Stil der Roland TB-303 für Acid-Linien.', 'Transistor%20Bass.htm'],
      ],
    },
    {
      kind: 'instrument', title: 'Schlagzeug', plugins: [
        ['BassDrum', 'F', 'Synthesizer für Bassdrums (Kicks).', 'BassDrum.htm'],
        ['Drumaxx', 'A', 'Drum-Synthesizer mit physikalischer Modellierung statt Samples.', 'Drumaxx.htm'],
        ['Drumpad', 'F', 'Modellierte Percussion mit zehn Pads, abgeleitet von Drumaxx.', 'Drumpad.htm'],
        ['FPC', 'F', 'Drum-Pads mit Samples, ähnlich einer MPC.', 'FPC.htm'],
        ['Fruity Kick', 'F', 'Einfacher Kick-Synthesizer.', 'Fruit%20Kick.htm'],
        ['Fruity DrumSynth Live', 'F', 'Drum-Synthesizer mit vielen Presets.', 'Fruity%20DrumSynth%20Live.htm'],
      ],
    },
    {
      kind: 'instrument', title: 'Tasten', plugins: [
        ['FL Keys', 'F', 'Klavier-, E-Piano- und Orgelklänge.', 'FL%20Keys.htm'],
      ],
    },
    {
      kind: 'instrument', title: 'Saiten', plugins: [
        ['Plucked!', 'F', 'Modellierte gezupfte Saiten wie Gitarre oder Harfe.', 'Plucked!.htm'],
        ['Sakura', 'A', 'Saiteninstrument mit physikalischer Modellierung.', 'Sakura.htm'],
      ],
    },
    {
      kind: 'instrument', title: 'Fertige Klänge', plugins: [
        ['FL Studio Mobile', 'F', 'Instrumente aus der App FL Studio Mobile.', 'FL%20Studio%20Mobile%20Rack.htm'],
        ['FLEX', 'F', 'Preset-Instrument mit fertigen Klangbibliotheken, der schnellste Weg zu guten Sounds.', 'FLEX.htm'],
      ],
    },
    {
      kind: 'instrument', title: 'Sampler', plugins: [
        ['Channel Sampler', 'F', 'Der Standard-Kanal für Samples: spielt eine Audiodatei ab, etwa einen Drum-Sound.', '../chansettings_sampler.htm'],
        ['DirectWave', 'F', 'Sampler für mehrschichtige Instrumente. In Fruity und Producer nur als Player, die volle Version zum Bauen eigener Instrumente ab Signature.', 'DirectWave.htm'],
        ['Fruity Granulizer', 'F', 'Granular-Synthesizer: zerlegt ein Sample in kleine Körner, um es zu dehnen, zu verstimmen oder Flächen daraus zu machen.', 'Fruity%20Granulizer.htm'],
        ['Fruity Slicer', 'F', 'Zerschneidet Drumloops in Stücke, die sich einzeln spielen lassen.', 'Fruity%20Slicer.htm'],
        ['Fruity Slicer 2', 'F', 'Weitere Fassung von Fruity Slicer zum Zerschneiden von Loops.', 'Fruity%20Slicer%202.htm'],
        ['Slicex', 'P', 'Zerschneidet Loops und Vocals automatisch in spielbare Stücke.', 'Slicex.htm'],
        ['Soundfont Player', 'P', 'Spielt Instrumente im SoundFont-Format (.sf2).', 'SoundFont%20Player.htm'],
        ['Wave Traveller', 'F', 'Spielt Samples wie beim Scratchen einer Platte ab.', 'Wave%20Traveller.htm'],
      ],
    },
    {
      kind: 'instrument', title: 'Experimentell', plugins: [
        ['BeepMap', 'F', 'Wandelt Bilder in Klang um.', 'BeepMap.htm'],
        ['Speech Synthesizer', 'F', 'Nur unter Windows: spricht eingetippten Text.', 'Speech%20Synth.htm'],
      ],
    },
    {
      kind: 'effect', title: 'EQ und Filter', plugins: [
        ['Fruity Parametric EQ 2', 'F', 'Der Standard-EQ: Frequenzen gezielt absenken oder anheben, mit Spektrumanzeige.', 'Fruity%20Parametric%20EQ%202.htm'],
        ['Fruity Parametric EQ', 'F', 'Ältere Fassung des parametrischen EQ.', 'Fruity%20Parametric%20EQ.htm'],
        ['EQUO', 'F', 'Grafischer EQ, der zwischen mehreren EQ-Kurven überblenden kann, eher für grobe Klangformung.', 'EQUO.htm'],
        ['Fruity Filter', 'F', 'Filter mit Resonanz für Sweeps und Build-ups.', 'Fruity%20Filter.htm'],
        ['Fruity Love Philter', 'F', 'Filter mit Hüllkurven für rhythmische Filter- und Gate-Effekte.', 'Fruity%20Love%20Philter.htm'],
        ['Frequency Splitter', 'F', 'Teilt das Signal in zwei oder drei Frequenzbänder, die sich getrennt bearbeiten lassen.', 'Frequency%20Splitter.htm'],
        ['Low Lifter', 'S', 'Ergänzt Obertöne im Bass, damit er auch auf kleinen Lautsprechern hörbar bleibt.', 'Low%20Lifter.htm'],
      ],
    },
    {
      kind: 'effect', title: 'Dynamik', plugins: [
        ['Fruity Compressor', 'F', 'Einfacher Kompressor: gleicht laute und leise Stellen an.', 'Fruity%20Compressor.htm'],
        ['Fruity Limiter', 'F', 'Limiter, Kompressor und Gate in einem, auch für Sidechain-Pumpen.', 'Fruity%20Limiter.htm'],
        ['Fruity Multiband Compressor', 'F', 'Kompressor, der mehrere Frequenzbänder getrennt bearbeitet.', 'Fruity%20Multiband%20Compressor.htm'],
        ['Soundgoodizer', 'F', 'Ein-Regler-Verdichter, der Spuren lauter und voller macht.', 'Soundgoodizer.htm'],
        ['Fruity Soft Clipper', 'F', 'Begrenzt Spitzen sanft statt hart.', 'Fruity%20Soft%20Clipper.htm'],
        ['Pressure', 'P', 'Stereo-Kompressor für das Mastering, mit Sidechain und elf Algorithmen.', 'Pressure.htm'],
        ['Maximus', 'P', 'Mehrband-Maximizer zum Mastern und Lautmachen.', 'Maximus.htm'],
        ['Emphasizer', 'F', 'Lautheits-Werkzeug für den Master: Limiter mit anschließender Sättigung.', 'Emphasizer.htm'],
        ['Emphasis', 'A', 'Mastering-Limiter, der laut macht und die Dynamik möglichst erhält.', 'Emphasis.htm'],
        ['Transient Processor', 'A', 'Formt Anschlag und Ausklang, macht Drums knackiger oder weicher.', 'Transient%20Processor.htm'],
        ['Transmitter', 'A', 'Trennt ein Signal in Anschlag und Ausklang, um beides getrennt zu bearbeiten.', 'Transmitter.htm'],
      ],
    },
    {
      kind: 'effect', title: 'Hall und Echo', plugins: [
        ['Fruity Reeverb 2', 'F', 'Der Standard-Hall: gibt Raum, gut als Send-Effekt.', 'Fruity%20Reeverb%202.htm'],
        ['Fruity Convolver', 'F', 'Hall aus Impulsantworten, also aus Aufnahmen echter Räume.', 'Fruity%20Convolver.htm'],
        ['LuxeVerb', 'A', 'Hochwertiger algorithmischer Hall.', 'LuxeVerb.htm'],
        ['Fruity Delay 3', 'F', 'Vielseitiges Echo mit Tempo-Sync, Filter und Modulation.', 'Fruity%20Delay%203.htm'],
        ['Fruity Delay 2', 'F', 'Einfaches Echo.', 'Fruity%20Delay%202.htm'],
        ['Fruity Delay Bank', 'F', 'Mehrere Echos mit eigenen Filtern und Effekten.', 'Fruity%20Delay%20Bank.htm'],
        ['Multiband Delay', 'P', 'Echos getrennt nach Frequenzbändern.', 'Multiband%20Delay.htm'],
      ],
    },
    {
      kind: 'effect', title: 'Modulation', plugins: [
        ['Fruity Chorus', 'F', 'Verdoppelt und verstimmt leicht, macht Klänge breiter.', 'Fruity%20Chorus.htm'],
        ['Fruity Flanger', 'F', 'Flanger: kreisender, düsenartiger Klang.', 'Fruity%20Flanger.htm'],
        ['Fruity Flangus', 'F', 'Mischung aus Flanger und Chorus.', 'Fruity%20Flangus.htm'],
        ['Fruity Phaser', 'F', 'Phaser: wandernde Kerben im Frequenzgang.', 'Fruity%20Phaser.htm'],
        ['Hyper Chorus', 'P', 'Chorus für sehr breite Flächen.', 'Hyper%20Chorus.htm'],
        ['Vintage Chorus', 'S', 'Nachbau klassischer Chorus-Geräte.', 'Vintage%20Chorus.htm'],
        ['Vintage Phaser', 'S', 'Nachbau klassischer Phaser-Geräte.', 'Vintage%20Phaser.htm'],
        ['Frequency Shifter', 'P', 'Verschiebt alle Frequenzen um einen festen Wert, für schräge und metallische Effekte.', 'Frequency%20Shifter.htm'],
      ],
    },
    {
      kind: 'effect', title: 'Verzerrung', plugins: [
        ['Fruity Blood Overdrive', 'F', 'Overdrive für warme bis kräftige Verzerrung.', 'Fruity%20Blood%20Overdrive.htm'],
        ['Fruity Fast Dist', 'F', 'Einfache, schnelle Verzerrung.', 'Fruity%20Fast%20Dist.htm'],
        ['Fruity WaveShaper', 'F', 'Verzerrung über eine selbst gezeichnete Kennlinie.', 'Fruity%20WaveShaper.htm'],
        ['Fruity Squeeze', 'F', 'Bitreduktion und Lo-Fi-Verzerrung, besonders für Drumloops.', 'Fruity%20Squeeze.htm'],
        ['Distructor', 'F', 'Verzerrungs-Rack mit bis zu vier Modulen wie Verzerrung, Filter, Chorus und Verstärker.', 'Distructor.htm'],
        ['Hardcore', 'S', 'Elf Gitarren-Effektpedale in einem Plugin.', 'Hardcore.htm'],
      ],
    },
    {
      kind: 'effect', title: 'Stimme und Tonhöhe', plugins: [
        ['Pitcher', 'P', 'Tonhöhenkorrektur in Echtzeit, auch für den typischen Auto-Tune-Effekt.', 'Pitcher.htm'],
        ['PitchHiker', 'A', 'Tonhöhenkorrektur und Stimmvariationen in Echtzeit, mit Harmonien, Formanten und Vibrato.', 'PitchHiker.htm'],
        ['Pitch Shifter', 'A', 'Verschiebt die Tonhöhe in Echtzeit.', 'Pitch%20Shifter.htm'],
        ['Vocodex', 'P', 'Vocoder: lässt ein Instrument mit der Sprachmelodie einer Stimme klingen.', 'Vocodex.htm'],
        ['Fruity Vocoder', 'F', 'Einfacher Vocoder.', 'Fruity%20Vocoder.htm'],
      ],
    },
    {
      kind: 'effect', title: 'Audio bearbeiten', plugins: [
        ['Edison', 'P', 'Audio-Editor und Recorder im Mixer: aufnehmen, schneiden, entrauschen, Loops vorbereiten.', 'Edison.htm'],
        ['Newtime', 'P', 'Verändert das Timing von Audio und gleicht es ans Projekttempo an.', 'Newtime.htm'],
        ['NewTone', 'S', 'Korrigiert und verändert die Tonhöhe von Audioaufnahmen Note für Note.', 'Newtone.htm'],
      ],
    },
    {
      kind: 'effect', title: 'Zeit und Rhythmus', plugins: [
        ['Gross Beat', 'S', 'Stotter-, Halftime-, Tape-Stop- und Lautstärke-Effekte im Takt.', 'Gross%20Beat.htm'],
        ['Transporter', 'A', 'Spielt in Echtzeit Loops ab, ausgelöst von Anschlägen im Eingangssignal.', 'Transporter.htm'],
        ['Fruity Scratcher', 'F', 'Scratch-Effekt wie mit einer Platte.', 'Fruity%20Scratcher.htm'],
      ],
    },
    {
      kind: 'effect', title: 'Stereobild', plugins: [
        ['Fruity Stereo Enhancer', 'F', 'Macht das Stereobild breiter oder schmaler.', 'Fruity%20Stereo%20Enhancer.htm'],
        ['Fruity Stereo Shaper', 'F', 'Formt das Stereobild genau, auch Mitte und Seiten getrennt.', 'Fruity%20Stereo%20Shaper.htm'],
        ['Spreader', 'P', 'Macht Signale breiter.', 'Spreader.htm'],
        ['Fruity Balance', 'F', 'Lautstärke und Panorama.', 'Fruity%20Balance.htm'],
        ['Fruity PanOMatic', 'F', 'Bewegt das Signal automatisch zwischen links und rechts.', 'Fruity%20PanOMatic.htm'],
      ],
    },
    {
      kind: 'effect', title: 'Mehrere Effekte', plugins: [
        ['Effector', 'F', 'Zwölf Effekte in einem, von Verzerrung über Filter bis Bitcrusher.', 'Effector.htm'],
        ['FL Studio Mobile Rack FX', 'F', 'Effekte aus der App FL Studio Mobile.', 'FL%20Studio%20Mobile%20Rack.htm'],
      ],
    },
    {
      kind: 'tool', title: 'Analyse', plugins: [
        ['Tuner', 'F', 'Stimmgerät.', 'Tuner.htm'],
        ['Wave Candy', 'F', 'Zeigt Wellenform, Spektrum und Pegel an.', 'Wave%20Candy.htm'],
        ['Fruity Spectroman', 'F', 'Spektrumanzeige.', 'Fruity%20Spectroman.htm'],
        ['Fruity dB Meter', 'F', 'Pegelanzeige in dB.', 'Fruity%20dB%20Meter.htm'],
        ['Fruity Big Clock', 'F', 'Zeigt Position oder Zeit groß an.', 'Fruity%20Big%20Clock.htm'],
      ],
    },
    {
      kind: 'tool', title: 'Steuerung', plugins: [
        ['Fruity Envelope Controller', 'F', 'Steuert Parameter anderer Plugins mit Hüllkurven und LFOs.', 'Fruity%20Envelope%20Controller.htm'],
        ['Fruity Keyboard Controller', 'F', 'Steuert Parameter über gespielte Noten.', 'Fruity%20Keyboard%20Controller.htm'],
        ['Fruity Peak Controller', 'F', 'Wandelt den Pegel eines Signals in ein Steuersignal, etwa für Sidechain-Effekte.', 'Fruity%20Peak%20Controller.htm'],
        ['Fruity Formula Controller', 'F', 'Erzeugt Automationsdaten aus selbst geschriebenen Formeln.', 'Fruity%20Formula%20Controller.htm'],
        ['Fruity X-Y Controller', 'F', 'Steuert zwei Parameter mit einem Punkt auf einer Fläche.', 'Fruity%20X-Y%20Controller.htm'],
        ['Fruity X-Y-Z Controller', 'F', 'Steuert mehrere Parameter über eine Fläche.', 'Fruity%20X-Y-Z%20Controller.htm'],
        ['Control Surface', 'F', 'Eigene Oberfläche aus Reglern und Tasten, verknüpft mit beliebigen Parametern.', 'Control%20Surface.htm'],
        ['Fruity Voltage Controller', 'F', 'Steuert analoge Hardware mit Steuerspannung (CV).', 'Fruity%20Voltage%20Controller.htm'],
        ['MIDI Out', 'F', 'Schickt Noten an externe Geräte oder Plugins.', 'MIDI%20Out.htm'],
      ],
    },
    {
      kind: 'tool', title: 'Noten', plugins: [
        ['VFX-Werkzeuge (7)', 'F', 'Bearbeiten Noten im Patcher: Key Mapper, Keyboard Splitter, Sequencer, Script, Level Scaler, Envelope und Color Mapper.', 'VFX%20Sequencer.htm'],
      ],
    },
    {
      kind: 'tool', title: 'System', plugins: [
        ['Patcher', 'F', 'Verbindet mehrere Plugins zu einem eigenen Instrument oder Effekt.', 'Patcher.htm'],
        ['Fruity Wrapper', 'F', 'Die Hülle, in der FL Studio Plugins anderer Hersteller lädt.', 'wrapper.htm'],
        ['Fruity Send', 'F', 'Schickt das Signal innerhalb einer Effektkette an einen anderen Mixer-Track.', 'Fruity%20Send.htm'],
      ],
    },
    {
      kind: 'tool', title: 'Video', plugins: [
        ['ZGameEditor Visualizer', 'F', 'Erstellt Musikvideos und Visuals zur Musik.', 'ZGameEditor%20Visualizer.htm'],
        ['Fruity Video Player', 'S', 'Spielt ein Video im Projekt ab, etwa zum Vertonen.', 'Fruity%20Video%20Player.htm'],
      ],
    },
    {
      kind: 'tool', title: 'Notizen', plugins: [
        ['Fruity NoteBook (3 Fassungen)', 'F', 'Notizen im Projekt speichern: NoteBook, NoteBook 2 und HTML NoteBook.', 'Fruity%20NoteBook.htm'],
      ],
    },
    {
      kind: 'tool', title: 'Sonstiges', plugins: [
        ['Razer Chroma', 'F', 'Steuert die Beleuchtung von Razer-Geräten passend zur Musik.', 'Razer%20Chroma.htm'],
        ['Fruity LSD', 'F', 'Nur unter Windows: spielt den DirectMusic-Synthesizer von Windows. Auf dem Mac ohne Funktion.', 'Fruity%20LSD.htm'],
      ],
    },
    {
      kind: 'old', title: 'Ältere Plugins', plugins: [
        ['FL Slayer', '', 'Älteres Gitarren-Instrument.', 'FL%20Slayer.htm'],
        ['Wasp / Wasp XT', '', 'Ältere Synthesizer im Analog-Stil.', 'Wasp.htm'],
        ['Fruity 7 Band EQ', '', 'Älterer EQ.', 'Fruity%207%20Band%20EQ.htm'],
        ['Fruity Bass Boost', '', 'Älterer Effekt zum Anheben der Bässe.', 'Fruity%20Bass%20Boost.htm'],
        ['Fruity Fast LP', '', 'Älterer, einfacher Tiefpassfilter.', 'Fruity%20Fast%20LP.htm'],
        ['Fruity Free Filter', '', 'Älterer Filter.', 'Fruity%20Free%20Filter.htm'],
        ['Fruity Reeverb', '', 'Ältere Fassung des Halls.', 'Fruity%20Reeverb.htm'],
        ['Fruity Delay', '', 'Älteste Fassung des Delays.', 'Fruity%20Delay.htm'],
        ['Fruity Center', '', 'Älteres Hilfs-Plugin.', 'Fruity%20Center.htm'],
        ['Fruity Phase Inverter', '', 'Älteres Hilfs-Plugin zum Umkehren der Phase.', 'Fruity%20Phase%20Inverter.htm'],
        ['Fruity Dance', '', 'Animierte Tanzfigur, eine Spielerei.', 'Fruity%20Dance.htm'],
        ['Dashboard', '', 'Älteres Werkzeug für eigene Bedienoberflächen.', 'Dashboard.htm'],
        ['ReWired', '', 'Älteres Werkzeug für die ReWire-Verbindung zu anderen Programmen.', 'ReWired.htm'],
        ['Fruity Mute 2', '', 'Älteres Hilfs-Plugin zum Stummschalten.', 'Fruity%20Mute%202.htm'],
      ],
    },
  ].map((group) => ({ ...group, plugins: group.plugins.map(([name, edition, text, page]) => ({ name, edition, text, page })) }));

  window.Studio.catalog = { editions, groups };
})();
