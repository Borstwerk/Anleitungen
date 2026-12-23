# Erster eigener Song

Station 3 des Lernpfads. Der erste Song ist eine Rakete. Vier Spuren sind vier Triebwerke, der Aufbau ist der Flugplan, und jeder erledigte Schritt zählt den Countdown herunter. Je mehr Spuren spielen, desto schneller steigt sie. Im Outro landet sie auf dem Mond.

- **Zielgruppe:** Einsteiger, die ihren ersten Song von Anfang bis Ende bauen wollen
- **Art:** Tutorial zum Ausprobieren, Begleiter beim Nachbauen
- **Stand:** 23.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Startrampe | Song abspielen, ab jedem Teil starten, Spuren am Boden einzeln hören und im Flug an- und ausschalten |
| Dein Bauplan | vier Stile mit Tempo, Tonart, Akkorden, Bass, Melodie und Beat, dazu MIDI-Dateien |
| Dein Flugplan | Aufbau als Raster, vier Rückmeldungen zum Spannungsbogen |
| Der Countdown | neun Schritte in FL Studio mit Ziel, Handgriffen, „Fertig, wenn“, Zeitangabe und Hörprobe |
| Houston, wir haben ein Problem | fünf typische Stolperstellen |
| Nach der Landung | nächste Übungen, Rechte beim Veröffentlichen |

## Gut zu wissen

- **MIDI-Dateien:** Akkorde, Bass und Melodie jedes Stils lassen sich für die Piano Roll herunterladen.
- **Hörproben:** Jeder Schritt hat eine, vom Metronom bis zum lauten Master.
- **Flugplan:** Er gibt Rückmeldung, zum Beispiel wenn beide Strophen gleich sind.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/blueprints.js` | die vier Stile mit allen Noten und was in jedem Sechzehntel klingt |
| `scripts/flight-plan.js` | Teile des Songs, Flughöhe, Dauer, Rückmeldungen |
| `scripts/first-song-store.js` | Speichern und Laden, prüft den Inhalt |
| `scripts/midi-file.js` | schreibt Noten als MIDI-Datei |
| `scripts/rocket-player.js` | spielt den Song oder vier Takte in Schleife |
| `scripts/plan-board.js`, `blueprint-view.js` | Raster des Flugplans, Zeichnung des Bauplans |
| `scripts/rocket-parts.js`, `flight-scenery.js`, `launch-pad.js` | Bauteile, Begegnungen unterwegs, Verhalten in 3D |
| `scripts/app.js` | verbindet alles |

Ein weiterer Stil braucht einen Eintrag in `styles` in `blueprints.js` und eine Kopfbedeckung für den Piloten in `createPilot`.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Schub und Tempo zeigen, wie voll ein Teil ist, ruhige Variante ohne Flug |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

Mit dem [Handbuch von FL Studio](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/) abgeglichen:

- [Tastenkürzel](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_shortcuts.htm)
- [Werkzeugleiste, Tempo und Pattern-Wähler](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/toolbar_panels.htm)
- [Channel Rack](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/channelrack.htm)
- [Piano Roll](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll.htm) und [ihr Menü](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll_menu.htm) mit MIDI-Import, Stamp und Scale highlighting
- [Playlist](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist.htm)
- [Audio aufnehmen](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/recording_audio.htm)
- [Levels, Mixing & Clipping](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/mixer_levelsandmixing.htm)
- [Export](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/fformats_save_export.htm)
- [Editionen und Testversion](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_feature.htm)

Tempo, Akkordfolgen, Beats, Zeitangaben und die Rückmeldungen am Flugplan sind Erfahrungswerte ohne Quelle.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 1024, 820 und 375 Pixel Breite ohne waagerechten Überlauf. In 3D Triebwerke, Tafel, Pilot, Startknopf und Mond ausgelöst. Start ab einem Teil, Spur im Flug umschalten, Landung am Ende, alle neun Hörproben, Countdown bis null, flache Ansicht, Drehung samt Unterseite, Speichern und Laden, unbrauchbarer Speicherinhalt, doppelte IDs.
- **MIDI:** Alle zwölf Dateien wieder eingelesen: Aufbau gültig, jede Note endet, Länge vier Takte, Tempo stimmt.
- **Pegel:** Alle vier Stile liegen mit allen vier Spuren vor dem Limiter bei höchstens −5,2 dB. Nur Hörprobe neun fährt absichtlich lauter hinein.
- **Bisherige Anleitung:** liest Stil und Häkchen.
- **Geprüft per Datei-Adresse:** Chrome ohne Oberfläche lädt die Seite ohne Fehler, auch mit reduzierter Bewegung und ohne WebGL. Klang lief dort nicht mit.
- **Links:** Alle Quellen antworten.
- **Gemessen, nicht gehört:** Ob die vier Stile gut klingen, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe und Menünamen, auch der Import der MIDI-Dateien.
- **Nicht geprüft:** Edge, Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Der Flugplan kennt sechs feste Teile mit fester Länge. Die Stimme ist nur in den Hörproben zu hören, nicht im ganzen Song.
