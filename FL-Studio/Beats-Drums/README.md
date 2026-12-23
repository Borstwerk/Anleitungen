# Beats und Drums

Station 4 des Lernpfads. Der Takt ist eine drehende Platte: Jeder Stift ist ein Schlag, seine Höhe die Lautstärke. Swing und Shift rücken die Stifte sichtbar neben die Rasterlinien.

- **Zielgruppe:** Einsteiger, die den Step-Sequencer aus dem [Grundkurs](../Grundkurs/) kennen
- **Art:** Erklärung mit Übungsteil, How-to für das Channel Rack, Nachschlagen
- **Stand:** 22.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Rhythmus-Platte | sieben Genres, Schläge auf der Platte setzen, Gerät rundum drehen |
| Drum-Labor | derselbe Takt als Raster, Lautstärke, Rolls, Swing, späte Snare, Humanize, Cut-Gruppe |
| Drei Formen | Four on the floor, Backbeat und Halftime als Formen im Kreis |
| Fünf Mittel | Swing, Lautstärke, Ghost Notes, Shift, Cut-Gruppe, jeweils ohne und mit zum Anhören |
| Sieben Genres | Tempo und Muster im Vergleich |
| In FL Studio bauen | sechs Aufgaben und Tasten für Mac oder Windows |
| Acht Übungen | Häkchen bleiben im Browser gespeichert |

## Gut zu wissen

- **Swing:** Der Vergleich läuft mit Lo-Fi. Swing verschiebt nur jede zweite Sechzehntel, bei Achtel-Hi-Hats ist fast nichts zu hören.
- **Drum & Bass:** Die zweite Kick liegt auf Schritt 11, also nach der 3.
- **Reggaeton:** Die Snare liegt auf den Schritten 4, 7, 12 und 15.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/genres.js` | Spuren, Muster und Texte der Genres |
| `scripts/groove.js` | Rechenregeln: Swing, Rolls, Cut-Gruppe |
| `scripts/demos.js` | Vergleiche „ohne“ und „mit“ |
| `scripts/turntable-parts.js`, `turntable.js` | Bauteile und Verhalten der Platte |
| `scripts/rhythm-dial.js` | Takt als Kreis in SVG, auch für die flache Ansicht |
| `scripts/step-grid.js` | Raster aus Knöpfen |
| `scripts/app.js` | verbindet alles |

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Drehung zeigt die Stelle im Takt, ruhige Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Drehung, Bildschleife nur bei Bedarf |

## Quellen

Menüpfade und Tasten stammen aus einer früheren Fassung dieser Seite und wurden seitdem nicht neu geprüft:

- [Handbuch: Channel Rack](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/channelrack.htm)
- [Handbuch: Channel Settings Misc](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/chansettings_misc.htm)
- [Handbuch: FPC](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/FPC.htm)
- [Handbuch: Keyboard Shortcuts](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_shortcuts.htm)

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** Ansichten in 1440 und 375 Pixel Breite, kein waagerechter Überlauf. Schläge auf der Platte setzen und löschen, Drehen ohne Verstellen des Beats, Abspielen mit laufender Platte, Vergleichsknöpfe, Lautstärke, Rolls, Pfeiltasten im Raster, Umschalter Mac und Windows.
- **Geprüft per Datei-Adresse:** Start in Chrome und Edge ohne Oberfläche, in Chrome auch mit reduzierter Bewegung und ohne WebGL.
- **Gemessen, nicht gehört:** Alle sieben Genres erreichen höchstens 0,79 von 1. Die Cut-Gruppe schneidet die offene Hi-Hat ab. Ob die Beats gut klingen, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe und wie weit FL Studio bei 100 % Swing verschiebt.
- **Nicht geprüft:** Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
