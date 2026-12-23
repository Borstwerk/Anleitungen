# Grundkurs

Station 1 des Lernpfads. FL Studio ist ein Puppenhaus mit fünf Fenstern: Browser, Channel Rack, Piano Roll, Playlist und Mixer. In jedem wohnt ein Teil des Songs. Geht ein Rollladen herunter, fehlt dieser Teil sofort im Klang.

- **Zielgruppe:** Einsteiger ohne Vorkenntnisse in FL Studio und Musiktheorie
- **Art:** Tutorial zum Ausprobieren
- **Stand:** 23.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Puppenhaus | Fenster öffnen und schließen, Klänge wählen, Clips setzen, Tempo an der Uhr drehen |
| Der Weg durchs Haus | die fünf Fenster mit Tasten für Mac und Windows und der Station, die sie vertieft |
| Zähl bis vier | Takt und Sechzehntel mitzählen, Tempo antippen, übliche Tempi |
| Bau den ersten Beat | Raster mit drei Aufgaben, die sich selbst prüfen, und drei Klangsets |
| Zwölf Töne reichen | Klaviatur mit Abständen, Tonleitern und Dreiklängen, dazu eine eigene Melodie über Akkorden |
| Aus der Schleife wird ein Song | acht Abschnitte für vier Spuren anordnen |
| Nicht lauter, sondern klarer | Regler, Hall und Anzeige bis über 0 dB |
| Nimm ihn mit | den eigenen Song als WAV-Datei speichern |
| Vier Wochen, ein Song | 15 Übungen zum Abhaken |
| Zehn Tasten für den Anfang | Tastenkürzel für Mac und Windows |

Beat, Melodie, Anordnung und Mischung gehören zu einem einzigen Song. Er spielt im Haus, in jedem Abschnitt und in der WAV-Datei.

## Gut zu wissen

- **Ein Song statt einzelner Übungen:** Am Ende steht eine WAV-Datei.
- **Nur der Überblick:** Filter, Kompressor, Akkorde je Tonart und die Rechner für Tempo und Tonart stehen in den Stationen Akkorde, Mischen und Remix.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/house-song.js` | Räume, Spuren, Klangsets, Vorlagen und der Plan, was wann klingt |
| `scripts/theory.js` | Tonleitern, Dreiklänge, Akkordfolgen und Abstände |
| `scripts/song-store.js` | Speichern und Laden, prüft den Inhalt |
| `scripts/house-player.js`, `wav-file.js` | spielt live, misst den Pegel, rechnet den Song aus und verpackt ihn als WAV |
| `scripts/house-parts.js`, `house-rooms.js`, `house.js` | Gebäude, Bewohner und Verhalten in 3D |
| `scripts/flat-house.js` | flache Ansicht, auch für Tastatur und Vorleseprogramm |
| `scripts/board.js` | Raster für Beat, Melodie und Clips |
| `scripts/counting.js`, `note-lab.js`, `mix-panel.js` | Zählen und Tempo, Klaviatur, Regler |
| `scripts/app.js` | verbindet alles |

Ein weiteres Klangset braucht nur einen Eintrag in `kits` in `house-song.js` und ein Glas im Regal, eine weitere Akkordfolge einen in `theory.js`.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Bewegung zeigt, welcher Raum gerade klingt, ruhige Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

Mit dem [Handbuch von FL Studio](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/) abgeglichen:

- [Tastenkürzel](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_shortcuts.htm)
- [Werkzeugleiste und Transport](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/toolbar_panels.htm)
- [Browser](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/browser.htm)
- [Channel Rack](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/channelrack.htm)
- [Piano Roll](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll.htm)
- [Playlist](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist.htm)
- [Mixer](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/mixer.htm)
- [Levels, Mixing & Clipping](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/mixer_levelsandmixing.htm)
- [Export](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/fformats_save_export.htm)

Der deutsche Menüname „Ansicht › Skala hervorheben“ ist in FL Studio nachgesehen. Tempi je Genre, 6 dB Abstand und der Vier-Wochen-Plan sind Richtwerte.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 1024, 820 und 375 Pixel Breite, Startbereich überall ohne waagerechten Überlauf. In 3D Rollläden, Gläser, Clips, Uhr, Start und Tür. Flache Ansicht, eine Fenstertaste und Leertaste, Aufgaben, Klaviatur, Tempo antippen, Start ab Takt, Mac und Windows, Speichern und Laden, unbrauchbarer Speicherinhalt, doppelte IDs.
- **WAV-Datei:** Der Browser liest sie, Stereo mit 44,1 kHz und 34 Sekunden bei 120 BPM. Der Download selbst wurde abgefangen, nicht ausgelöst.
- **Pegel:** In der Grundstellung liegt die lauteste Stelle bei −6,5 dB, mit allen Reglern auf 100 bei +2,3 dB. Die Warnung bei über 0 dB wurde mit einem vorgegebenen Pegel ausgelöst, nicht mit dem laufenden Song, weil die Seite beim Test im Hintergrund lief.
- **Bisherige Anleitung:** liest die Häkchen und lässt den Song stehen.
- **Geprüft per Datei-Adresse:** Chrome ohne Oberfläche lädt die Seite ohne Fehler, auch mit reduzierter Bewegung und ohne WebGL. Klang lief dort nicht mit.
- **Links:** Alle Quellen antworten.
- **Gemessen, nicht gehört:** Die drei Klangsets sind ähnlich laut. Ob Song und Klänge gefallen, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe.
- **Nicht geprüft:** Edge, Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Ein Beat ist einen Takt lang, die Melodie zwei, der Song immer 16. Die Tür am Haus zeigt den Export nur, gespeichert wird im Abschnitt „Nimm ihn mit“.
