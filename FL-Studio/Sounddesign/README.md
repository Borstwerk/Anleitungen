# Sounddesign

Station 6 des Lernpfads. Das Gerät ist ein Walzwerk für Klang: Drei Kurvenscheiben (Oszillatoren) geben einem Band seine Zacken, eine Walze (Filter) drückt sie glatt, zwei Backen (Hüllkurve) lassen das Band mal hoch, mal flach durch. Rechts kommt heraus, was man hört.

- **Zielgruppe:** Einsteiger, die Presets benutzen und verstehen wollen, wie Klänge entstehen
- **Art:** Erklärung mit Übungsteil, How-to für 3x Osc und die Kanal-Einstellungen, Nachschlagen
- **Stand:** 22.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Klangwalzwerk | acht Rezepte spielen, an Walze, Knöpfen und Schiebern ziehen, Wellenform und LFO-Ziel wechseln, Gerät rundum drehen |
| Vier Bauteile, unzählige Klänge | Oszillator, Filter, Hüllkurve, LFO und fünf Wellenformen mit ihren Obertönen zum Anhören |
| Das ganze Werk, aufgeklappt | alle Regler in der Reihenfolge des Signalwegs mit ihrem Ort in FL Studio, Klaviatur mit gehaltenen Tönen |
| Sechs Dinge zum Hinhören | Wellenform, Filter, Detune, Hüllkurve, LFO, Glide, jeweils als Paar |
| Acht Rezepte zum Nachbauen | Sub-Bass, 808, Reese, Wobble, Pluck, Pad, Lead, Brass mit Steckbrief |
| In 3x Osc bauen | sechs Aufgaben und die nächsten Synthesizer nach Edition |
| Acht Übungen | Häkchen bleiben im Browser gespeichert |

## Gut zu wissen

- **Kanal-Einstellungen:** Der Klick auf den Kanal-Knopf öffnet das Plugin. Die Einstellungen liegen hinter dem Zahnrad im Fenster des Plugins.
- **Panning** hat laut Handbuch nur einen LFO, keine Hüllkurve.
- **Regler:** Drehen wirkt auch auf Töne, die schon klingen. Hüllkurven gelten ab dem nächsten Ton.
- **Mac und Windows:** Eine Wahl fehlt, weil auf dieser Seite keine Tastenkürzel vorkommen.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/parameters.js` | alle Regler mit Bereich, Skala und Anzeige |
| `scripts/demos.js` | Hörbeispiele als Paare |
| `scripts/phrase-player.js` | spielt Phrasen über den Taktgeber |
| `scripts/sound-ribbon.js` | das Klangband als Zahlenreihe, mit den Regeln aus `patch.js` |
| `scripts/ribbon-chart.js` | zeichnet das Band flach |
| `scripts/patch-editor.js` | die Regler im Labor |
| `scripts/rolling-mill-parts.js`, `rolling-mill.js` | Bauteile und Verhalten der Maschine |
| `scripts/app.js` | verbindet alles |

Rezepte, Rechenregeln und Klangerzeuger liegen in `../shared/scripts/` (`recipes.js`, `patch.js`, `voice-engine.js`), weil auch [Genre-Projekte](../Genre-Projekte/) sie benutzt.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Bewegung zeigt den Klang, ruhige Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Drehung, Bildschleife nur bei Bedarf |

## Quellen

Am 22.12.2026 mit dem Handbuch abgeglichen:

- [Handbuch: 3x Osc](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/3x%20Osc.htm): Formen, Coarse und Fine Tuning, Mix Level
- [Handbuch: Channel Settings](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/chansettings.htm): Weg zu den Kanal-Einstellungen
- [Handbuch: Envelope / Instrument](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/chansettings_ins.htm): Hüllkurven, LFO, Filtertypen, Mod X und Mod Y
- [Handbuch: Miscellaneous](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/chansettings_misc.htm): Mono, Porta, SLIDE
- Handbuch: [FLEX](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/FLEX.htm), [Sytrus](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Sytrus.htm), [Kepler](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Kepler.htm), [Harmless](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Harmless.htm)
- Editionen: aus der [Plugin-Anleitung](../Plugins/) übernommen, nicht neu geprüft

Die Rezepte sind gängige Ausgangspunkte der Klangsynthese, keine Handbuch-Werte.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** Ansichten in 1440 und 375 Pixel Breite, kein waagerechter Überlauf. Walze, Knöpfe, Schieber, Scheiben und LFO-Rad, Drehen, Rück- und Unterseite, flache Ansicht. Abspielen, Rezept während des Spielens wechseln, alle Hörbeispiele starten und anhalten, Töne halten mit Maus und Computertastatur, Mono, Oktave, Zurücksetzen, Häkchen, lokale Links.
- **Geprüft per Datei-Adresse:** Start in Chrome und Edge ohne Oberfläche, in Chrome auch mit reduzierter Bewegung und ohne WebGL.
- **Gemessen, nicht gehört:** Rezepte und Hörbeispiele erreichen höchstens 0,66 von 1, ein absichtlich extremer Klang 0,99. Ob es gut klingt, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe, deutsche Bezeichnungen und ob die Rezepte in 3x Osc ähnlich klingen.
- **Nicht geprüft:** Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Das Band streckt die Wellen, damit man sie sieht, und zeigt die empfundene statt der gemessenen Lautstärke. Bei Akkorden zeigt es nur den zuletzt angeschlagenen Ton. Bei reduzierter Bewegung steht es still. Wechselt ein Oszillator von oder zu Rauschen, gilt das erst ab dem nächsten Ton.
