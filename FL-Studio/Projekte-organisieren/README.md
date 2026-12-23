# Projekte organisieren

Station 2 des Lernpfads. Ein Song ist ein Koffer. Die Projektdatei klebt als Zettel im Deckel, Samples und Aufnahmen stehen auf Kisten daneben und müssen eingepackt werden. Zuhause klingt alles. Erst nach einer Reise hört man, was fehlt.

- **Zielgruppe:** Einsteiger, die ihre ersten Songs speichern, auch in der Testversion
- **Art:** Tutorial zum Ausprobieren
- **Stand:** 23.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Koffer | Samples ein- und auspacken, Song abspielen, drei Reisen: Downloads ausmisten, anderer Computer, Testversion am nächsten Tag |
| Ein Koffer pro Song | Projektordner mit drei Fächern, sechs Schritte in FL Studio, Warnung vor Cloud-Ordnern |
| Die Testversion hat ein Schloss | was sie speichert und exportiert, dazu ein Versuch mit einem Testplugin, dessen Einstellungen verloren gehen können |
| Namen, die du wiederfindest | Namensschema bauen und sehen, wie sich der Ordner sortiert |
| Wenn FL Studio abstürzt | sechs Backup-Stufen und wie viele Minuten Arbeit ein Absturz kostet, 3-2-1-Regel |
| Handgepäck: exportieren | Vorhaben ankreuzen, passende Exporte bekommen |
| Ausmisten | vier Makros und ihre Fallen |
| Koffer packen | acht Übungen zum Abhaken |

## Gut zu wissen

- **Hören statt Lesen:** Ein fehlendes Sample ist eine Lücke im Song.
- **Project bones** speichert Presets und Noten, kein Projekt.
- **Select unused channels** sieht nur nach Noten. Ein markierter Kanal kann trotzdem als Audio-Clip in der Playlist liegen.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/luggage.js` | Gepäckstücke, Reisen, was am Ziel ankommt, und die Noten des Songs |
| `scripts/project-store.js` | Speichern und Laden, prüft den Inhalt |
| `scripts/case-player.js` | spielt den Song mit allem, was da ist |
| `scripts/case-items.js`, `case-parts.js`, `suitcase.js` | Figuren, Koffer und Bahnsteig, Verhalten in 3D |
| `scripts/flat-case.js` | flache Ansicht, auch für Tastatur und Vorleseprogramm |
| `scripts/plugin-lab.js`, `name-lab.js`, `backup-lab.js`, `export-list.js` | je ein Versuch in den Abschnitten |
| `scripts/app.js` | verbindet alles |

Eine weitere Reise braucht nur einen Eintrag in `trips` in `luggage.js` und einen Satz in `describe`.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Einpacken und Reisen zeigen Ursache und Folge, ruhige Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

Mit dem [Handbuch von FL Studio](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/) abgeglichen:

- [Editionen und Testversion](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_feature.htm)
- [File-Menü](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/menu_file.htm)
- [Project general settings](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/songsettings_settings.htm)
- [File settings, Backup und User data folder](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/envsettings_files.htm)
- [Browser](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/browser.htm)
- [Export](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/fformats_save_export.htm)
- [Tools und Makros](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/menu_tools.htm)
- [Tastenkürzel](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_shortcuts.htm)

Namensschema und 3-2-1-Regel sind Empfehlungen. Dass „Dokumente“ auf neuen Rechnern oft in der Cloud liegt, ist Erfahrungswissen ohne Quelle.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 1024, 820 und 375 Pixel Breite, Seite überall ohne waagerechten Überlauf. In 3D Trommel, Kassette, Kaktus, Projektdatei, Handgepäck, Startknopf und Koffer angeklickt. Drehung, Taste 1, flache Ansicht auf Handy und großem Bildschirm, alle drei Reisen, Speichern und Laden, unbrauchbarer Speicherinhalt, doppelte IDs.
- **Logik:** Reisen mit leerem und vollem Koffer, vier Abläufe mit dem Testplugin, alle Backup-Stufen bei fünf Zeitpunkten, Dateinamen mit Umlauten und Sonderzeichen, Sortierung mehrerer Versionen.
- **Pegel:** Der ganze Song liegt vor dem Limiter bei höchstens −5,2 dB.
- **Bisherige Anleitung:** liest Häkchen und Export-Vorhaben und lässt den Koffer stehen.
- **Geprüft per Datei-Adresse:** Chrome ohne Oberfläche lädt die Seite ohne Fehler, auch mit reduzierter Bewegung und ohne WebGL. Klang lief dort nicht mit.
- **Links:** Alle Quellen antworten.
- **Gemessen, nicht gehört:** Ob Song und Lücken gut klingen, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe und Menünamen.
- **Nicht geprüft:** Edge, Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Der Koffer kennt vier Gepäckstücke und nur Plugins fremder Hersteller. Die Rechnung zum Absturz lässt Backups vor riskanten Schritten weg.
