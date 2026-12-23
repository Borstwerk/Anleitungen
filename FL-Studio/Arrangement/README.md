# Arrangement

Station 7 des Lernpfads. Das Gerät ist eine Achterbahn: Jeder Abschnitt des Songs ist ein Turm, jede Spur eine Schicht, und die Energiekurve liegt als Gleis obendrauf. Ein Riser wird zur Rampe, Stille zu einer Lücke, über die der Zug springt. In der Loop-Falle ist die Strecke flach.

- **Zielgruppe:** Einsteiger, die einen Loop haben und nicht weiterkommen
- **Art:** Erklärung mit Übungsteil, How-to für die Playlist, Nachschlagen
- **Stand:** 22.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Achterbahn | vier Songformen abfahren, Abschnitte wählen, Spuren schalten, Tempo drehen, Gerät rundum drehen |
| Ohne Tal kein Berg | Blöcke, Kontrast, Pop und EDM im Vergleich, übliche Längen |
| Bau deine Strecke | Raster wie in der Playlist: Spuren schalten, Abschnitte einfügen, verschieben, verdoppeln, löschen, Länge und Übergänge wählen, Vorschau oder ganzer Song |
| Sieben Übergänge zum Hinhören | Riser, Snare-Roll, Drum-Fill, Crash, Stille, Filter-Sweep, Downlifter, jeweils ohne und mit |
| In fünf Schritten aus der Loop-Falle | ein Loop wird Schritt für Schritt zum Song, jeder Stand zum Anhören und Weiterbauen |
| In der Playlist bauen | sechs Aufgaben für Mac und Windows, Werkzeuge |
| Checkliste | acht Punkte, Häkchen bleiben im Browser gespeichert |

## Gut zu wissen

- **Musik:** Es spielt der Song der Startseite, also das, was in den Stationen davor entstanden ist. Längen gelten für 116 BPM.
- **Übergänge** gehören zur Grenze zwischen zwei Abschnitten und sind einzeln schaltbar, auch Filter-Sweep und Drum-Fill.
- **Extras:** Eine sechste Spur mit Streichern, Chor und Percussion zeigt, wie der letzte Refrain größer wird.
- **Loop-Falle:** Die fünf Wege heraus bauen aufeinander auf und sind hörbar.
- **Marker:** Weitere Marker entstehen laut Handbuch per Rechtsklick auf einen vorhandenen Marker, nicht auf die Zeitleiste.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/song-form.js` | Spuren, Abschnitte, Übergänge und Songformen |
| `scripts/energy-curve.js` | Energiekurve, zugleich die Strecke |
| `scripts/song-player.js` | übersetzt eine Stelle im Song in Töne |
| `scripts/demos.js`, `rescue-steps.js` | Hörbeispiele und die fünf Schritte |
| `scripts/song-chart.js` | flache Zeichnung des Songs |
| `scripts/song-board.js` | Raster im Labor |
| `scripts/coaster-parts.js`, `coaster.js` | Bauteile und Verhalten der Achterbahn |
| `scripts/app.js` | verbindet alles |

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | der Zug zeigt die hörbare Stelle, ruhige Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

Am 22.12.2026 mit dem Handbuch abgeglichen:

- [Handbuch: Playlist](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist.htm): Werkzeuge, Marker, Zeitauswahl, Insert space, Make unique, Arrangements, Gruppen, Mute und Solo, Consolidate
- [Handbuch: Patterns Menu](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/menu_patterns.htm): Split by channel, Clone, Rename and color
- [Handbuch: Keyboard and Mouse Shortcuts](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_shortcuts.htm): alle Tastenkürzel, Ersatz für Einfg und Entf auf dem Mac

Songformen, Längen, Übergänge und die Gewichte der Spuren sind gängige Praxis oder Faustregeln, keine Handbuch-Werte.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** Ansichten in 1440 und 375 Pixel Breite, kein waagerechter Überlauf der Seite. Schilder, Spurtasten, Turmschichten, Tempoknopf, Startknopf, Drehen, Rück- und Unterseite, flache Ansicht. Abschnitte einfügen, verdoppeln, verschieben, löschen, Länge ändern, Grenzen bei 1 und 16 Abschnitten. Spur umschalten während des Spielens, Ende des Songs. Alle Hörbeispiele und Schritte starten und anhalten. Lokale Links, Namen der Bedienelemente, doppelte IDs.
- **Geprüft per Datei-Adresse:** Start in Chrome und Edge ohne Oberfläche, in Chrome auch mit reduzierter Bewegung und ohne WebGL.
- **Gemessen, nicht gehört:** Formen und Hörbeispiele erreichen höchstens 0,89 von 1. Stille senkt den Pegel fast auf null, Drops und Refrains sind lauter als Breaks und Bridges. Ob es gut klingt, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe, deutsche Bezeichnungen und ob <kbd>Cmd</kbd> <kbd>Fn</kbd> <kbd>Return</kbd> auf dem Mac wirklich Insert space auslöst.
- **Nicht geprüft:** Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Die Lücke für die Stille ist breiter gezeichnet, als sie dauert. In der Vorschau fährt der Zug über lange Abschnitte schneller. In Tabs im Hintergrund bleibt die Anzeige stehen, bis man zurückkehrt.
