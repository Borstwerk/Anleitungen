# Sampling und Chopping

Station 13 des Lernpfads. Eine Aufnahme ist ein Laib Brot, dessen Umriss die Wellenform zeigt. Ein Messer schneidet ihn in Scheiben, und die Scheiben belegen ein Brett mit 32 Plätzen. Wo eine Scheibe liegt, da klingt sie.

- **Zielgruppe:** Einsteiger, die Loops und Aufnahmen nicht nur ablegen, sondern umbauen wollen
- **Art:** Erklärung zum Ausprobieren und How-to
- **Stand:** 22.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Klangbäckerei | Beat, Klavier, Stimme oder eigene Datei schneiden, Scheiben mit Tonhöhe und Richtung auf zwei Takte verteilen, sieben Vorlagen |
| Setz das Messer an | den Schnitt an einer Snare verschieben und hören, was zu früh und zu spät bedeutet |
| Hör den Unterschied | sieben Vergleiche: Tempo, Raster oder Schläge, Abschneiden, Declick, Rückwärts, neue Kick, Lo-Fi |
| Welches Messer wofür? | sieben Werkzeuge und ab welcher Edition es sie gibt |
| So geht es in FL Studio | sieben Aufgaben für Mac und Windows |
| Wessen Brot ist das? | was du veröffentlichen darfst, mit dem Pastiche-Urteil von 2026 |
| Jetzt selbst backen | fünf Übungen zum Abhaken |

## Gut zu wissen

- **Fruity Slicer 2** ist in jeder Edition enthalten und der empfohlene Einstieg.
- **Cut itself** wirkt laut Handbuch nicht auf Noten der Piano Roll. Für einstimmiges Spiel nennt die Seite Mono.
- **Hi-Hats in FPC:** Die geschlossene schneidet die offene ab, nicht umgekehrt.
- **Rechte:** Demo-Projekte und der Ordner Misc sind nicht freigegeben. Berücksichtigt ist das Urteil des Gerichtshofs der EU vom 14. April 2026.
- **Bäckerei:** Jede Scheibe auf dem Brett hat eine eigene Tonhöhe und Richtung.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/recordings.js` | berechnet Beat, Klavier und Stimme, übernimmt eigene Dateien |
| `scripts/slicing.js` | schneidet im Raster oder an den Schlägen |
| `scripts/patterns.js` | Vorlagen und fertige Rezepte für das Brett |
| `scripts/bakery-store.js` | Regelbereiche, Speichern und Laden |
| `scripts/slice-player.js` | spielt Scheiben, live und im Voraus berechnet |
| `scripts/examples.js` | Klänge der Hörvergleiche und der Schnittübung |
| `scripts/bread.js`, `bakery-parts.js`, `bakery.js` | Brot, Bauteile und Verhalten der 3D-Bäckerei |
| `scripts/flat-bakery.js` | flache Ansicht, auch für Tastatur und Vorleseprogramm |
| `scripts/cut-drill.js` | Schnittübung |
| `scripts/bakery-panel.js` | Knöpfe und Regler |
| `scripts/app.js` | verbindet alles |

Eine weitere Vorlage braucht nur einen Eintrag in `patterns.js`, eine weitere Aufnahme einen in `recordings.js` und ihre Krustenfarbe in `app.js`.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Bewegung zeigt Schnitt und klingende Scheibe, ruhige Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

Am 22.12.2026 abgeglichen.

Aus dem [Handbuch von FL Studio](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/):

- [Fruity Slicer 2](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Slicer%202.htm)
- [Fruity Slicer](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Slicer.htm)
- [Slicex](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Slicex.htm)
- [FPC](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/FPC.htm)
- [Sampler-Kanal](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/chansettings_sampler.htm)
- [Miscellaneous Channel Settings](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/chansettings_misc.htm)
- [Audio Clips](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist_audioclip.htm)
- [Edison](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Edison.htm)
- [Fruity Granulizer](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Granulizer.htm)
- [Editionen im Vergleich](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_editions.htm)
- [Copyright & Included Content](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_copyright.htm)

Andere:

- [Gerichtshof der EU, Pressemitteilung 50/26 vom 14.04.2026 zu C-590/23](https://curia.europa.eu/site/upload/docs/application/pdf/2026-04/cp260050de.pdf). Das Urteil selbst wurde nicht gelesen.

Tipps zur Zahl der Scheiben und zum Schnitt am Akkordwechsel sind Erfahrungswerte.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 1024, 820 und 375 Pixel Breite ohne waagerechten Überlauf. In 3D Scheibe nehmen, auflegen und wegnehmen, Schnitt, Messer, Rückwärts, Tonhöhe, Start und Rückseite. Flache Ansicht mit Pfeiltasten, Leertaste, alle Hörknöpfe, Speichern und Laden, doppelte IDs.
- **Eigene Datei:** mit künstlichen WAV-Dateien von 8 und 0,4 Sekunden und einer unlesbaren Datei. MP3 wurde nicht probiert.
- **Vorlagen:** Alle sieben belegen das Brett bei jeder Aufnahme und jedem Schnitt nur mit vorhandenen Scheiben. Das Rezept gibt es bei eigenen Dateien nicht.
- **Bisherige Anleitung:** liest die Häkchen und lässt den Stand der Bäckerei stehen.
- **Geprüft per Datei-Adresse:** Chrome ohne Oberfläche lädt die Seite ohne Fehler, auch mit reduzierter Bewegung und ohne WebGL. Klang lief dort nicht mit.
- **Links:** Alle Quellen antworten.
- **Gemessen, nicht gehört:** Zusammengehörige Fassungen sind gleich laut. Ob die Vergleiche überzeugen und die Rezepte gut klingen, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe und deutsche Bezeichnungen.
- **Nicht geprüft:** Edge, Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Höchstens 16 Scheiben, bei mehr Schlägen zählen die lautesten. Von eigenen Dateien werden nur die ersten zwei Takte benutzt, ihr Tempo musst du eintragen. Sie sind nach dem Neuladen weg. Das Brett kennt nur Sechzehntel, Scheiben dazwischen rücken auf den nächsten Platz.
