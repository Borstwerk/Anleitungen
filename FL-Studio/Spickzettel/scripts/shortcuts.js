/*
 * Alle Kürzel, geschrieben wie auf dem Mac. Aus Schreibweise, Bereich und Text entsteht der Name im Lernstand.
 * Wer einen Text ändert, verliert also dessen Lernstand.
 */
(() => {
  'use strict';

  const areas = [
    {
      id: 'win', label: 'Fenster und Wiedergabe', guide: { folder: 'Grundkurs', title: 'Grundkurs' },
      shortcuts: [
        ['Space', 'Wiedergabe starten und stoppen'], ['Cmd Space', 'Wiedergabe starten und pausieren'], ['L', 'Zwischen Pattern- und Song-Modus wechseln'],
        ['R', 'Aufnahme an oder aus'], ['Cmd P', 'Vorzähler vor der Aufnahme an oder aus'], ['Cmd M', 'Metronom an oder aus'],
        ['Cmd T', 'Computer-Tastatur als Klaviatur nutzen'], ['Cmd H', 'Alle Klänge sofort stoppen (Panik)'], ['Delete', 'Einrasten am Raster an oder aus'],
        ['F4', 'Nächstes leeres Pattern, mit Fenster für den Namen'], ['F5', 'Playlist zeigen oder verbergen'], ['F6', 'Channel Rack zeigen oder verbergen'],
        ['F7', 'Piano Roll zeigen oder verbergen'], ['F8', 'Plugin Picker öffnen'], ['Option F8', 'Browser zeigen oder verbergen'], ['Cmd F', 'Browser durchsuchen'],
        ['F9', 'Mixer zeigen oder verbergen'], ['F10', 'MIDI-Einstellungen'], ['F11', 'Song-Info'], ['F12', 'Alle Fenster schließen'],
        ['Tab', 'Zwischen Fenstern wechseln'], ['Esc', 'Fenster schließen'], ['Cmd Shift H', 'Fenster neu anordnen'],
      ],
    },
    {
      id: 'file', label: 'Datei und Bearbeiten', guide: { folder: 'Projekte-organisieren', title: 'Projekte organisieren' },
      shortcuts: [
        ['Cmd S', 'Speichern'], ['Cmd Shift S', 'Speichern unter'], ['Cmd N', 'Als neue Version speichern'], ['Cmd O', 'Projekt öffnen'],
        ['Option 0–9', 'Zuletzt geöffnete Projekte'], ['Cmd R', 'Als WAV exportieren'], ['Cmd Shift R', 'Als MP3 exportieren'], ['Cmd Shift M', 'Als MIDI exportieren'],
        ['Cmd Z', 'Letzten Schritt rückgängig (nochmal: wiederholen)'], ['Cmd Option Z', 'Schritt für Schritt zurück'],
      ],
    },
    {
      id: 'pr', label: 'Piano Roll', guide: { folder: 'Akkorde-Melodien', title: 'Akkorde und Melodien' },
      shortcuts: [
        ['P', 'Werkzeug Draw (Stift)'], ['B', 'Werkzeug Paint (malen)'], ['D', 'Werkzeug Delete'], ['T', 'Werkzeug Mute'], ['C', 'Werkzeug Slice'],
        ['E', 'Werkzeug Select'], ['Y', 'Werkzeug Playback'], ['Z', 'Werkzeug Zoom'],
        ['Cmd A', 'Alles auswählen'], ['Cmd D', 'Auswahl aufheben'], ['Cmd B', 'Auswahl nach rechts verdoppeln'], ['Cmd G', 'Ausgewählte Noten zusammenkleben'],
        ['Cmd U', 'Quick Chop: Noten zerhacken'], ['Cmd L', 'Quick legato: Lücken schließen'], ['Option Q', 'Quantize-Fenster öffnen'],
        ['Cmd Option Q', 'Quick quantize: aufs Raster ziehen'], ['Shift Q', 'Nur die Startzeiten quantisieren'], ['Shift D', 'Notenlängen verwerfen'],
        ['Cmd ↑ / ↓', 'Auswahl eine Oktave höher oder tiefer'], ['Shift ↑ / ↓', 'Auswahl einen Halbton höher oder tiefer'],
        ['Option V', 'Ghost channels: Noten anderer Kanäle grau zeigen'], ['Option P', 'Akkordfolge erzeugen (Generate chord progression)'],
        ['Option A', 'Arpeggiate'], ['Option S', 'Strum'], ['Option R', 'Randomize'], ['Option E', 'Riff machine'], ['Option C', 'Farbe der Noten ändern'],
      ],
    },
    {
      id: 'pl', label: 'Playlist', guide: { folder: 'Arrangement', title: 'Arrangement' },
      shortcuts: [
        ['P', 'Werkzeug Draw'], ['B', 'Werkzeug Paint'], ['D', 'Werkzeug Delete'], ['T', 'Werkzeug Mute'], ['S', 'Werkzeug Slip'], ['C', 'Werkzeug Slice'],
        ['E', 'Werkzeug Select'], ['Y', 'Werkzeug Playback'],
        ['Cmd B', 'Auswahl nach rechts verdoppeln'], ['Shift Cmd B', 'Gewählte Spuren klonen'], ['Shift Cmd V', 'Clips eigenständig machen (Make unique)'],
        ['Cmd G', 'Gewählte Clips zusammenführen'], ['Option M', 'Auswahl stumm schalten'], ['Option T', 'Marker hinzufügen'],
        ['Cmd Fn Return', 'Leere Takte einfügen (Insert space)'], ['Cmd Fn Delete', 'Takte entfernen (Delete space)'],
        ['Shift Cmd C', 'Pattern klonen'], ['F2', 'Pattern umbenennen und färben'],
      ],
    },
    {
      id: 'cr', label: 'Channel Rack', guide: { folder: 'Beats-Drums', title: 'Beats und Drums' },
      shortcuts: [
        ['Cmd K', 'Graph Editor öffnen'], ['Shift Cmd ← / →', 'Schritte nach links oder rechts schieben'], ['Option C', 'Gewählte Kanäle klonen'],
        ['Option ↑ / ↓', 'Kanal nach oben oder unten verschieben'], ['Option G', 'Gewählte Kanäle gruppieren'], ['Option Z', 'Kanäle zusammenfalten (zip)'],
        ['Option U', 'Kanäle wieder aufklappen (unzip)'], ['Option M', 'Mixer-Spur neben jedem Kanal zeigen oder verbergen'], ['Cmd L', 'Kanäle auf freie Mixer-Spuren legen'],
        ['Cmd 1–0', 'Die ersten zehn Kanäle solo schalten'], ['Cmd C / X / V', 'Schritte kopieren, ausschneiden, einfügen'],
      ],
    },
    {
      id: 'mx', label: 'Mixer', guide: { folder: 'Mischen', title: 'Mischen und Mastern' },
      shortcuts: [
        ['S', 'Aktuelle Spur solo'], ['Option S', 'Solo mit allem, was an der Spur hängt'], ['F2', 'Spur umbenennen'],
        ['Cmd L', 'Gewählte Kanäle mit der gewählten Mixer-Spur verbinden'], ['Option L', 'Kanäle auswählen, die mit der Spur verbunden sind'],
        ['Option R', 'Scharfgeschaltete Spuren als WAV rendern'], ['Cmd A', 'Alle Spuren auswählen'],
      ],
    },
    {
      id: 'mouse', label: 'Mausgriffe', guide: { folder: 'Grundkurs', title: 'Grundkurs' },
      shortcuts: [
        ['Klick', 'Channel Rack: Schritt setzen. Piano Roll und Playlist: Note oder Clip setzen'], ['Rechtsklick', 'Schritt, Note oder Clip löschen'],
        ['Option Mausrad', 'Piano Roll: Lautstärke der Note unter der Maus ändern'], ['Cmd Klick', 'Piano Roll: auswählen, ohne Werkzeug zu wechseln'],
        ['Cmd Ziehen', 'Playlist: Zeitbereich auf dem Taktlineal wählen'], ['Shift Option Mausrad', 'Playlist: Clip fein verschieben'],
        ['Rechtsklick', 'Auf einem Regler: Menü mit Create automation clip'], ['Option Klick', 'Graph Editor: Wert eines Schritts zurücksetzen'],
      ],
    },
  ];

  /** Zehn für den Anfang, als `bereich schreibweise`. Damit kommt man durch die ersten Stationen. */
  const STARTER = ['win Space', 'win L', 'win F5', 'win F6', 'win F7', 'win F9', 'file Cmd S', 'file Cmd Z', 'pr Cmd B', 'pr Cmd Option Q'];

  const MODIFIERS = { Fn: 'fn', Cmd: 'cmd', Option: 'option', Shift: 'shift' };
  const MOUSE = ['Klick', 'Rechtsklick', 'Mausrad', 'Ziehen'];
  const DIGITS = [...'1234567890'];
  const ARROWS = { '↑': 'up', '↓': 'down', '←': 'left', '→': 'right' };

  /** „Cmd C / X / V“ wird zu Umschalttasten und drei möglichen Tasten, „0–9“ zu zehn. */
  function parse(notation) {
    const words = notation.split(' ').filter((word) => word !== '/');
    const rest = words.filter((word) => !MODIFIERS[word]);
    return {
      modifiers: words.filter((word) => MODIFIERS[word]).map((word) => MODIFIERS[word]),
      mouse: rest.find((word) => MOUSE.includes(word)) ?? null,
      choices: rest.filter((word) => !MOUSE.includes(word)).map((word) => ({
        range: word.includes('–') ? word : null,
        keys: word.includes('–') ? DIGITS : [ARROWS[word] ?? word.toLowerCase()],
      })),
    };
  }

  const shortcuts = areas.flatMap((area) => area.shortcuts.map(([notation, text]) => ({
    area, notation, text, id: area.id + notation + text, isStarter: STARTER.includes(`${area.id} ${notation}`), ...parse(notation),
  })));

  window.Studio.shortcutTable = { areas, shortcuts };
})();
