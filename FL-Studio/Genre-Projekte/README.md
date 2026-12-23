# Genre-Projekte

Station 8 des Lernpfads. Das Gerät ist ein Modellbausatz: Links hängen die Teile im Gießrahmen, rechts entsteht das Modell. Aus Trap wird eine Mausefalle, aus House ein Haus, aus Lo-Fi ein Kassettenrekorder. Jeder Bauschritt in FL Studio ist ein Teil, und sobald es sitzt, spielt seine Spur mit.

- **Zielgruppe:** Einsteiger, die die Stationen davor kennen und einen ganzen Track nachbauen wollen
- **Art:** How-to in 29 Schritten, dazu Übungsteil und Vergleich
- **Stand:** 22.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Bausatz | Genre wählen, Teile einsetzen und ausbauen, anhören, Gerät rundum drehen |
| Bauanleitung | Trap und House mit je 10, Lo-Fi mit 9 Schritten: Handgriffe, Noten oder Raster, Begründung, Hörknöpfe, Häkchen |
| Jetzt die Teile tauschen | Drums, Noten, Klang und Tempo aus verschiedenen Bausätzen mischen |
| Daran erkennst du sie | die drei Genres im Vergleich |
| Und jetzt deiner | sechs Aufgaben für einen eigenen Track |

## Gut zu wissen

- **Sidechain:** Die Kick-Spur wird laut Handbuch per Rechtsklick auf den Wähler SIDECHAIN im Fruity Limiter ausgesucht.
- **Klänge:** Pad, 808, Pluck und Lead sind die Rezepte aus [Sounddesign](../Sounddesign/).

## Aufbau

Die Texte der Bauschritte stehen in `index.html`. Die Skripte ergänzen Noten, Raster und Knöpfe.

| Datei | Aufgabe |
|---|---|
| `scripts/kits.js` | Spuren, Noten und Reihenfolge der Bauteile |
| `scripts/sounds.js` | Klänge und ihre Lautstärke |
| `scripts/kit-player.js` | mischt Bausätze und spielt sie über den Taktgeber |
| `scripts/kit-progress.js` | Häkchen an den Bauschritten |
| `scripts/note-charts.js` | Raster und Piano Roll |
| `scripts/part-list.js`, `manual.js` | Teilelisten und Seiten der Bauanleitung |
| `scripts/swap-lab.js` | Tausch-Labor |
| `scripts/model-flag.js` | die Fahne auf jedem fertigen Modell |
| `scripts/model-mousetrap.js`, `model-house.js`, `model-recorder.js` | die drei Modelle |
| `scripts/workbench-parts.js`, `workbench.js` | Bauteile und Verhalten der Werkbank |
| `scripts/app.js` | verbindet alles |

Ein neuer Bausatz braucht einen Eintrag in `kits.js`, ein Modell, das in `workbench-parts.js` eingetragen ist, und die Texte in `index.html`.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Teile bewegen sich mit ihrer Spur, ruhige Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

Am 22.12.2026 mit dem Handbuch abgeglichen:

- [Channel Rack](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/channelrack.htm): Pattern Length, Fill each, Graph Editor, Swing
- [Piano roll](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll.htm): Snap to scale, Strum
- [Miscellaneous Channel Settings](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/chansettings_misc.htm): Mono, Slide, Cut Groups, Shift, Swing
- [Envelope / Instrument Settings](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/chansettings_ins.htm): Hüllkurven
- [Mixer](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/mixer.htm) und [Fruity Limiter](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Limiter.htm): Sidechain
- [Fruity Filter](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Filter.htm): Cutoff Freq, Low Pass
- [Patterns Menu](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/menu_patterns.htm): Split by channel
- [Exporting Audio & MIDI](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/fformats_save_export.htm): WAV, Split mixer tracks
- [Trial mode](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_feature.htm): Grenzen der Testversion
- [Keyboard and Mouse Shortcuts](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_shortcuts.htm): alle Tastenkürzel

Noten und Muster sind eigene Beispiele. Tempo, Swing, Lautstärken, EQ-Werte und Songlängen sind gängige Praxis oder Faustregeln, keine Handbuch-Werte.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** Ansichten in 1440, 820 und 375 Pixel Breite, kein waagerechter Überlauf der Seite. Am Gerät Start, Bausatz-Taste, „Weiter“ und ein Teil im Rahmen, Drehen, Rück- und Unterseite, flache Ansicht. Wechsel von Bausatz und Schritt während des Spielens. Blättern, beide Hörknöpfe, Tausch-Labor mit Würfeln, Lokale Links, Namen der Bedienelemente, doppelte IDs.
- **Geprüft per Datei-Adresse:** Start in Chrome und Edge ohne Oberfläche, in Chrome auch mit reduzierter Bewegung und ohne WebGL.
- **Gemessen, nicht gehört:** Die drei Bausätze und alle 81 Tauschmischungen erreichen höchstens 0,87 von 1, übersteuern also nicht. Ob sie gut klingen, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe und deutsche Bezeichnungen. Kein Track wurde nach der Anleitung nachgebaut, die Zeitangabe von ein bis zwei Stunden ist geschätzt.
- **Nicht geprüft:** Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Das Tausch-Labor hat kein eigenes Modell, die Werkbank steht dabei still. In Tabs im Hintergrund bleibt die Anzeige stehen, bis man zurückkehrt.
