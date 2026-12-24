| Ein alter Traum | warum es diese Seiten gibt |
# Wie das entstanden ist

Die Lernmaschine der Startseite, in sechs Schichten zerlegt. Jede Schicht steht für einen Teil der Arbeit: Ideen, Gestaltung, Code, Vision, Regeln und Prüfung.

- **Zielgruppe:** alle, die wissen wollen, wie Rainer und die KI Claude diese Seiten zusammen gebaut haben
- **Art:** Erklärung
- **Stand:** 23.12.2026

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Zerlegt | Schicht wählen, Maschine zusammenbauen und zerlegen, Song spielen, Batterie herausnehmen |
| Wie dieser Kurs entstanden ist | was von Rainer kam und was von Claude, dazu vier Anstöße und ihre Folgen |
| Fünf Tage im Dezember 2026 | Ablauf von der ersten Fassung bis heute |
| Ein Wert für Bild und Klang | eine Figur verschieben und den Code sehen, der Bild und Ton zugleich setzt |
| Vom Thema zum Bild | zehn Themen und was ihr Gerät erklärt |
| Was schiefging | vier Fehler und wodurch sie auffielen |
| Geprüft und offen | gilt für die ganze Sammlung |
| Was sich bewährt hat | vier Erfahrungen zum Nachmachen |

## Gut zu wissen

- **Platine:** Jeder Chip ist eine Datei aus `shared/scripts`, seine Fläche entspricht den Zeilen. Die Zahlen stehen mit Datum in `scripts/code-map.js` und werden von Hand aktualisiert, gezählt mit `wc -l shared/scripts/*.js`.
- **Code im Labor:** Die Seite zeigt den Quelltext der laufenden Funktion `placeFigure`. Er kann also nicht vom Verhalten abweichen.
- **Batterie:** Ohne sie wird der Song langsamer und verstummt, der Bildschirm geht aus.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/layers.js` | die sechs Schichten, ihre Texte und Aufschriften |
| `scripts/code-map.js` | Dateien mit Zeilenzahl, Verteilung auf der Platine |
| `scripts/exploded-parts.js`, `exploded-machine.js` | Bauteile und Verhalten in 3D |
| `scripts/flat-layers.js` | flache Ansicht |
| `scripts/place-lab.js` | Labor mit Figur und Code |
| `scripts/app.js` | verbindet alles |

Tasten, Bildschirm und Maße der Maschine kommen aus [`shared`](../README.md#gemeinsame-bausteine-in-shared), dieselben wie auf der Startseite.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [explanation-docs](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/explanation-docs/SKILL.md) | Belegtes von Einschätzung trennen, keine nachträglich erfundenen Gründe |
| [natuerliches-schreiben](https://github.com/Borstwerk/KI-Regeln/blob/main/Schreiben/Skills/natuerliches-schreiben/SKILL.md) | sachlicher Text ohne Werbung |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Zerlegen zeigt, was worin steckt, ruhige Variante ohne Bewegung |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

- **Tage und Reihenfolge:** Versionsgeschichte des ursprünglichen Projekts. Sie ist nicht öffentlich.
- **Ein alter Traum:** von Rainer erzählt, mit KI-Unterstützung formuliert
- **Rollen und Anstöße:** Arbeitsverlauf vom 22. und 23.12.2026, nicht öffentlich
- **Fehler:** Beschreibungen der Änderungen 6, 13 und 16 und der Arbeitsverlauf beim Vergleich der Editionen, ebenfalls nicht öffentlich
- **25 Slots:** [Handbuch: Mixer](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/mixer.htm)
- **Regeln:** [AGENTS.md](../../AGENTS.md), auf der Bodenplatte gekürzt
- **Zeilen:** eigene Zählung vom 23.12.2026
- **Einschätzung, nicht belegt:** „Was sich bewährt hat“

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 1024, 820 und 375 Pixel Breite, bei 1024, 820 und 375 ohne waagerechten Überlauf. Alle sechs Schichten in 3D angeklickt, von vorn, hinten und unten angesehen, zerlegt und zusammengebaut, dazu die flache Ansicht.
- **Batterie:** Während des Songs herausgenommen: Er verstummt, „Abspielen“ ist gesperrt. Wieder eingelegt spielt er weiter.
- **Labor:** Figur mit Maus und Pfeiltasten verschoben. Links, Mitte und rechts gemessen, höchster Ausschlag 0,85 von 1. Eine frühere Fassung übersteuerte ganz außen, deshalb läuft der Song hier einkanalig durch das Labor.
- **Platine:** Alle Zeilenzahlen mit den Dateien verglichen.
- **Geprüft per Datei-Adresse:** Chrome ohne Oberfläche, normal, mit reduzierter Bewegung und ohne WebGL. Keine Fehler, kein Zugriff aufs Netz, alle Verweise vorhanden.
- **Startseite nach dem Umzug der Maschine:** Sie lädt und spielt weiterhin.
- **Nicht geprüft:** Klang mit dem Ohr, Edge, Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug.
- **Bekannte Grenze:** Für die erste Fassung bis zum 20.12. ist nicht belegt, wer welchen Teil geschrieben hat. Die Seite macht dazu keine Aussage.
