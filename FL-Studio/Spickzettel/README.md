# Spickzettel

Seite zum Nachschlagen. Tastenkürzel sind Stepptanz: Ein unsichtbarer Tänzer aus Melone, zwei Lackschuhen und Stock springt auf einer Riesentastatur jedes Kürzel vor. Zwei Füße und ein Stock genügen, denn kein Kürzel hier braucht mehr als drei Tasten.

- **Zielgruppe:** alle, die Kürzel nachschlagen, üben oder ausdrucken wollen
- **Art:** Nachschlagewerk mit Übung
- **Stand:** 23.12.2026, abgestimmt auf FL Studio 2026, Mac und Windows.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Tastatur, Nachschlagen | Taste oder Kombination drücken und sehen, was sie in welchem Fenster tut. Hell sind die Tasten, die weiterführen |
| Tastatur, Üben | Kürzel zur Aufgabe drücken, mit einem Anfang aus zehn Kürzeln, nach Bereich oder mit allen |
| Alle Kürzel auf einem Zettel | 104 Einträge in sieben Bereichen mit Suche, Filter, Mac-Symbolen und Ausdruck auf ein Blatt, vorn und hinten |
| Wenn ein Kürzel nichts tut | drei häufige Gründe |
| Mac und Windows übersetzen | welche Tasten einander entsprechen |

## Gut zu wissen

- **Takte unter Windows:** „Leere Takte einfügen“ und „Takte entfernen“ heißen Strg+Einfg und Strg+Entf.
- **Clip mit dem Mausrad verschieben** geht laut Handbuch in der Grundeinstellung mit Shift und Option (Alt), nicht mit Shift allein.
- **Rückwärts suchen:** von der Taste zur Wirkung.
- **Üben:** Du drückst das Kürzel wirklich, auf dem Bildschirm oder auf deiner Tastatur.
- **Tippen statt Kürzel:** Buchstaben spielen Töne, solange „Typing keyboard to piano“ an ist.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/shortcuts.js` | alle Kürzel nach Bereich, in Mac-Schreibweise |
| `scripts/notation.js` | übersetzt zwischen Mac und Windows, benennt und zeichnet Tasten |
| `scripts/layouts.js` | Tastenfelder von Mac und Windows-PC, deutsche Belegung |
| `scripts/lookup.js` | von der Kombination zur Wirkung |
| `scripts/key-input.js` | Klicks und echte Tastatur |
| `scripts/practice.js` | Aufgaben wählen und urteilen |
| `scripts/sheet-store.js` | Speichern und Laden, prüft den Inhalt |
| `scripts/key-list.js` | Liste mit Suche und Filter |
| `scripts/flat-keyboard.js` | flache Ansicht |
| `scripts/taps.js` | Klang und Zeitplan der Schritte |
| `scripts/dancer-parts.js`, `dance-floor.js` | Bauteile und Verhalten in 3D |
| `scripts/app.js` | verbindet alles |

Ein weiteres Kürzel braucht nur eine Zeile in `shortcuts.js`. Liste, Suche, Übung, Tastatur und Tänzer folgen daraus.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [reference-docs](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/reference-docs/SKILL.md) | Aufbau nach Bereichen, feste Spalten, Suche |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Schritte zeigen die Reihenfolge der Tasten, ruhige Variante ohne Bewegung |

## Quellen

- [Handbuch: Keyboard & Mouse Shortcuts](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_shortcuts.htm)
- [Handbuch: Piano roll menu](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll_menu.htm), [Playlist](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist.htm) und [Channel Rack](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/channelrack.htm)
- [Apple: Funktionstasten auf dem Mac](https://support.apple.com/de-de/102439)

Der Hinweis zu F-Tasten auf Windows-Laptops ist allgemeine Erfahrung, je nach Hersteller verschieden.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 1024, 820 und 375 Pixel Breite, bei 1440 und 375 ohne waagerechten Überlauf. Tasten in 3D angeklickt, Vorderseite, Rückseite und Unterseite, flache Ansicht, Suche.
- **Kürzel:** Alle Einträge mit dem Handbuch verglichen. Automatisch geprüft: Jede der 120 Kombinationen je System liegt auf der Tastatur, führt zurück zu ihrem Eintrag und braucht höchstens drei Tasten.
- **Übung:** 400 Runden mit richtiger Antwort, dazu falsche Antwort, Vortanzen und Zurücksetzen.
- **Echte Tastatur:** nur mit nachgestellten Tastendrücken, für Windows und Mac.
- **Ausdruck:** als PDF aus Chrome, zwei Seiten. Nicht auf Papier.
- **Geprüft per Datei-Adresse:** Chrome ohne Oberfläche, normal, mit reduzierter Bewegung und ohne WebGL.
- **Nicht in FL Studio geprüft:** Kein Kürzel wurde im Programm gedrückt.
- **Nicht geprüft:** Klang mit dem Ohr, Edge, Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug.
- **Bekannte Grenzen:** Auf dem Handy sind die Tasten der Tastatur nur gut 20 Pixel breit. Einige Kürzel behält der Browser für sich, die Seite nennt sie und nimmt dafür Klicks an.
