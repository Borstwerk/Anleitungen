# Akkorde und Melodien

Station 5 des Lernpfads. Das Gerät ist ein Selbstspielklavier: Eine Papierrolle läuft über die Tasten, und jeder Streifen drückt die Taste, über der er liegt. Von solchen Rollen hat das Piano Roll seinen Namen. Töne außerhalb der Tonart sind versenkt.

- **Zielgruppe:** Einsteiger ohne Notenkenntnisse, die den [Grundkurs](../Grundkurs/) kennen
- **Art:** Erklärung mit Übungsteil, How-to für das Piano Roll, Nachschlagen
- **Stand:** 22.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Selbstspielklavier | 24 Tonarten, zehn bekannte Akkordfolgen, jede Taste mit Namen spielt ihren Akkord, Gerät rundum drehen |
| Sieben Töne, sieben Akkorde | Klaviatur, Stufen, Dur und Moll, parallele Tonarten |
| Vier Akkorde, eine Melodie | eigene Folge, Grundstellung oder Umkehrungen, Melodie setzen oder vorschlagen lassen, Regel-Check |
| Fünf Dinge zum Hinhören | Dur und Moll, Spannung, Umkehrungen, Ton auf der Eins, Arpeggio, jeweils als Paar |
| Im Piano Roll bauen | Notennamen in FL Studio, sechs Aufgaben und Tasten für Mac oder Windows |
| Acht Übungen | Häkchen bleiben im Browser gespeichert |

## Gut zu wissen

- **H und B:** FL Studio benennt Noten englisch. H heißt dort B, B heißt A#. Die Seite übersetzt die gewählte Tonart.
- **Umkehrungen:** Das Labor zählt, wie viele Halbtöne die Stimmen wandern.
- **Melodie:** Jeder Vorschlag wird vor der Ausgabe mit dem eigenen Regel-Check geprüft. Neue Akkorde bekommen eine neue Melodie, selbst gesetzte bleiben stehen.
- **Snap to scale:** Vorhandene Noten rasten erst beim Bewegen ein.
- **Nicht enthalten:** Riff machine sowie Analyze und Humanize im Akkord-Werkzeug.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/harmony.js` | Rechenregeln: Tonarten, Akkorde, Umkehrungen |
| `scripts/progressions.js` | bekannte Akkordfolgen |
| `scripts/melody.js` | Melodie prüfen und vorschlagen |
| `scripts/arrangement.js` | macht daraus Noten für Klang, Papier und Labor |
| `scripts/demos.js` | Hörbeispiele als Paare |
| `scripts/key-picker.js` | Wahl der Tonart |
| `scripts/lab.js` | Akkorde und Melodie als Raster |
| `scripts/paper-roll.js`, `pianola-parts.js`, `pianola.js` | Papier, Bauteile und Verhalten des Klaviers |
| `scripts/app.js` | verbindet alles |

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Papier zeigt die Stelle im Song, ruhige Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Drehung, Bildschleife nur bei Bedarf |

## Quellen

Am 22.12.2026 mit dem Handbuch abgeglichen:

- [Handbuch: Piano roll](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll.htm): Snap to scale, Chord Stamp, Lautstärke per Mausrad
- [Handbuch: Piano roll menu](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll_menu.htm): Menüs, Ghost channels, Tasten der Werkzeuge
- [Handbuch: Chord Progression Tool](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll_chordprogression.htm)
- [Handbuch: Keyboard Shortcuts](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_shortcuts.htm)
- [Wikipedia: Piano roll](https://en.wikipedia.org/wiki/Piano_roll), zur Herkunft des Namens

Tonleitern, Akkordfolgen und Melodie-Regeln sind gängige Musiktheorie.

## Prüfstand

- **Geprüft per Rechnung:** Schreibweise aller 24 Tonarten und ihrer Akkorde durchgesehen. Alle zehn Folgen liegen in jeder passenden Tonart im Tastenbereich, Umkehrungen haben nie längere Wege als die Grundstellung. 2400 vorgeschlagene Melodien erfüllen alle fünf Regeln.
- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** Ansichten in 1440 und 375 Pixel Breite, kein waagerechter Überlauf der Seite. Tasten anklicken, Tempo-Knopf, Drehen, Rück- und Unterseite, Abspielen, Tonart wechseln, eigene Folge, Melodie setzen und löschen, Vergleichsknöpfe, Häkchen, flache Ansicht.
- **Geprüft per Datei-Adresse:** Start in Chrome und Edge ohne Oberfläche, in Chrome auch mit reduzierter Bewegung und ohne WebGL.
- **Gemessen, nicht gehört:** Gemessene Songs erreichen höchstens 0,80 von 1. Ob es gut klingt, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe, die Beschriftung der Tasten und deutsche Menünamen.
- **Nicht geprüft:** Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Auf dem Handy sind die Tasten des 3D-Klaviers schmal, bequemer ist die Klaviatur im ersten Abschnitt. Das Notenblatt lässt sich dort seitlich schieben. Der Bass steht im Labor, aber nicht auf dem Papier, weil er unter der tiefsten Taste liegt. In Moll fehlt der oft benutzte Dur-Akkord auf der fünften Stufe.
