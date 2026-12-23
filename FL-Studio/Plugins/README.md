# Plugins

Station 11 des Lernpfads. Das Gerät ist ein Pedalbrett mit sechs Tieren. Jedes Tier ist ein Effekt und bewegt sich so, wie der Effekt arbeitet. Wer sie weckt und umsteckt, hört, was Effekte tun und warum ihre Reihenfolge zählt.

- **Zielgruppe:** Einsteiger, die vor 121 Plugins stehen und nicht wissen, womit sie anfangen sollen
- **Art:** Erklärung zum Ausprobieren, How-to und Nachschlagewerk
- **Stand:** 22.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Pedalbrett | Verzerrung, Filter, Chorus, Stottern, Echo und Hall wecken, umstecken und einstellen, mit Arpeggio, Stimme, Beat oder eigener Datei |
| Drei Sorten, drei Orte | Instrumente, Effekte und Werkzeuge, Weg des Klangs, Slot oder Send, Presets |
| Die Reihenfolge macht den Klang | drei Paare zum Vergleichen, eines davon klingt absichtlich gleich |
| Elf Tricks mit einer Stimme | Hörbeispiele mit Rezept und nötiger Edition |
| Zwölf reichen für den Anfang | Starter-Set und fünf übliche Ketten |
| So geht es in FL Studio | acht Aufgaben für Mac und Windows |
| Alle zum Nachschlagen | alle Plugins mit Suche, Sorte, Edition und Link zum Handbuch |
| Jetzt dein Zoo | acht Schritte zum Abhaken |

## Gut zu wissen

- **Slots:** Eine Mixerspur hat 25 Slots, nicht zehn.
- **FL Cloud Plugins:** Sie sind für alle Kunden kostenlos, Abonnenten bekommen mehr.
- **Testversion:** Die Seite warnt davor, ein Projekt mit fremden Plugins vor dem Freischalten erneut zu speichern.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/pedals.js` | Namen, Farben und Texte der Pedale, fertige Ketten |
| `scripts/sources.js` | berechnet Arpeggio, Stimme, Beat und Begleitung |
| `scripts/effects.js` | die sechs Effekte |
| `scripts/effect-chain.js` | steckt sie in beliebiger Reihenfolge zusammen, live und im Voraus berechnet |
| `scripts/voice-tricks.js` | Klänge der Hörbeispiele |
| `scripts/animal-parts.js`, `board-parts.js`, `pedalboard.js` | Tiere, Bauteile und Verhalten des 3D-Geräts |
| `scripts/flat-board.js` | flache Ansicht |
| `scripts/catalog.js`, `catalog-view.js` | Daten und Anzeige des Nachschlagewerks |
| `scripts/app.js` | verbindet alles |

Eine weitere Kette braucht nur einen Eintrag in `pedals.js`, ein neues Plugin nur eine Zeile in `catalog.js`.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Tiere folgen dem Ton und schlafen, wenn sie nichts tun, ruhige Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

Am 22.12.2026 abgeglichen, alle aus dem [Handbuch von FL Studio](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/):

- [FL Studio Editions Compared](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_editions.htm)
- [FL Studio Editions & Features](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_feature.htm)
- [Mixer Explained](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/mixer.htm)
- [Plugin Wrapper](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/wrapper.htm)
- [Installing Plugins](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_externalplugins.htm)
- [Pitcher](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Pitcher.htm)
- [NewTone](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Newtone.htm)
- [Pitch Shifter](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Pitch%20Shifter.htm)
- [Fruity Vocoder](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Vocoder.htm)
- [Gross Beat](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Gross%20Beat.htm)
- [Fruity Limiter](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Limiter.htm)
- [Fruity Filter](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Filter.htm)
- [Fruity Chorus](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Chorus.htm)
- [Sampler-Kanal](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/chansettings_sampler.htm)

Starter-Set, Ketten, Frequenzen und die Beschreibungen der Tricks sind Erfahrungswerte, keine Handbuch-Werte. Die Beschreibungen im Nachschlagewerk stammen aus einer früheren Fassung. Nur ihre Editionen wurden erneut mit der Tabelle im Handbuch verglichen.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 820 und 375 Pixel Breite, kein waagerechter Überlauf. Am Gerät Pedal wecken, umstecken, Knopf drehen, Quelle wählen, Start, Drehen, Rückseite und Unterseite. Leertaste, Regler und Umstecken per Tastatur, flache Ansicht, alle Hörbeispiele, Suche und Editionen im Nachschlagewerk, doppelte IDs.
- **Eigene Datei:** mit einer künstlichen WAV-Datei und einer unlesbaren Datei geprüft, nicht mit echter Musik.
- **Geprüft per Datei-Adresse:** Chrome ohne Oberfläche lädt die Seite ohne Fehler, auch mit reduzierter Bewegung und ohne WebGL. Den Klang habe ich dort nicht gestartet.
- **Links:** Alle Handbuchseiten antworten, auch die aus dem Nachschlagewerk.
- **Gemessen, nicht gehört:** Filter und Verzerrung ändern die Lautstärke meist um weniger als 3 dB. Das Echo wird ganz aufgedreht bis zu 4 dB lauter, das Stottern beim Beat bis zu 6 dB. Das Paar Filter und Echo klingt in beiden Reihenfolgen rechnerisch gleich. Ob die Effekte gut klingen und die Stimmtricks überzeugen, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe und deutsche Bezeichnungen.
- **Nicht geprüft:** Edge, Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Die Effekte sind im Browser nachgebaut. Bei Autotune, Tonhöhe, Chor und Stimmfarbe singt die berechnete Stimme neu, echte Plugins verbiegen eine Aufnahme und hinterlassen mehr Spuren. Das Nachschlagewerk zählt etwas anders als Image-Line, weil es kleine Werkzeuge zusammenfasst.
