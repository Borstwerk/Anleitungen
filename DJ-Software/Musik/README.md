# Musik einsortieren

Station 2 des Kurses. Zwölf Platten stehen ungeordnet im Regal, und ein Gast hat es eilig. Erst suchst du nach Gehör, dann analysierst und sortierst du, und derselbe Gast ist in Sekunden bedient.

- **Zielgruppe:** wer Musik hat, aber noch keine Ordnung darin
- **Art:** Tutorial zum Ausprobieren, dazu eine Liste zum Nachschlagen
- **Danach kannst du:** Songs analysieren, Messfehler erkennen, sortieren, Listen anlegen und ein schiefes Taktraster geraderücken

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der Ordner `DJ-Software` muss zusammenbleiben, weil alle Seiten `shared` benutzen. Stelle die Lautstärke zuerst niedrig ein.

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Rundgang | sieben Schritte: hineinhören, erster Wunsch, Tempo mittippen, Analyse, Messfehler, Sortieren, Liste |
| Sitzt das Raster? | Taktstriche auf die Bassdrum schieben, mit Klick zum Hören |
| So heißt es bei dir | acht Funktionen und ihre Namen in sechs Programmen, dazu je eine Besonderheit |
| Übungen | sechs Aufgaben im eigenen Programm |

## Gut zu wissen

- **Die Analyse ist gespielt.** Tempo und Tonart der zwölf Songs stehen in `shared/scripts/songs.js`. Der Messfehler bei „Rolltreppe“ (87 statt 174 BPM) ist Absicht.
- **Beim Mittippen zählt auch halbes und doppeltes Tempo.** Verlangt sind acht Schläge mit höchstens fünf Prozent Abweichung.
- **Alles geht auch ohne 3D.** Neben der Aufgabe stehen dieselben Songs als Liste, für Tastatur, Touch und die flache Ansicht.
- **Der Stand bleibt erhalten,** aber nur in deinem Browser. Jeder Schritt lässt sich über seine Nummer wiederholen.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/crate.js` | Zustand der Kiste: Reihenfolge, Zettel, Liste, Wunsch, getipptes Tempo |
| `scripts/tour-steps.js` | Texte, Ausgangslage und Ziele der sieben Schritte |
| `scripts/shelf-parts.js`, `shelf.js` | Bauteile und Verhalten des Regals in 3D |
| `scripts/song-list.js` | dieselben Songs als Liste |
| `scripts/grid-lab.js` | das Rasterlabor |
| `scripts/app.js` | verbindet alles |

Die zwölf Songs und ihre Berechnung liegen in [`shared`](../README.md#gemeinsame-bausteine-in-shared), weil spätere Stationen sie auch benutzen. Das Regal ist auf zwölf Plätze gebaut.

Die Namen je Programm stehen in [`names/library-names.js`](../shared/scripts/names/library-names.js). Der [Spickzettel](../Spickzettel/) liest dieselbe Datei.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [tutorial](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/tutorial/SKILL.md) | erst das Problem erleben, dann die Lösung, nach jedem Schritt ein sichtbares Ergebnis |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Hüllen hüpfen beim Sortieren an ihren neuen Platz, mit ruhiger Fassung |

## Quellen

- VirtualDJ: [Analyze](https://virtualdj.com/manuals/virtualdj/interface/database/analyze.html), [Search Database](https://virtualdj.com/manuals/virtualdj/interface/database/search.html), [Listen](https://virtualdj.com/manuals/virtualdj/interface/database/playlists.html), [Filter](https://virtualdj.com/manuals/virtualdj/interface/database/smartfolders.html), [BPM Editor](https://virtualdj.com/manuals/virtualdj/editors/bpmeditor.html), [Optionen](https://virtualdj.com/manuals/virtualdj/appendix/optionslist.html)
- djay Pro für Mac: [Analyze](https://help.algoriddim.com/user-manual/djay-pro-mac/preparing-your-music/track-analysis/analyze), [Playlists](https://help.algoriddim.com/user-manual/djay-pro-mac/preparing-your-music/your-collection/playlists), [Beatgrid editor](https://help.algoriddim.com/user-manual/djay-pro-mac/preparing-your-music/track-analysis/beatgrid-editor), [Settings](https://help.algoriddim.com/user-manual/djay-pro-mac/settings/library)
- [rekordbox 7.3.0, Handbuch](https://cdn.rekordbox.com/files/20261125175011/rekordbox7.3.0_manual_EN.pdf), Seiten 14, 15, 21, 58, 77 und 233
- Serato DJ Pro: [Analyzing Files](https://support.serato.com/hc/en-us/articles/14361068095759-Analyzing-Files), [Crates](https://support.serato.com/hc/en-us/articles/227561407), [Smart Crates](https://support.serato.com/hc/en-us/articles/203021384), [Beatgrids](https://support.serato.com/hc/en-us/articles/202856014). Diese Seiten lehnen automatische Abrufe ab und wurden nur als Auszug aus der Suche gesehen.
- Traktor Pro: [Track Collection](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/managing-your-track-collection), [Playlists](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/working-with-playlists), [Preferences](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/preferences)
- Mixxx 2.5: [Library](https://manual.mixxx.org/2.5/en/chapters/library.html), [Key Detection](https://manual.mixxx.org/2.5/en/chapters/preferences/key_detection.html)

„Noch nicht geprüft“ heißt: Die gelesenen Quellen sagen dazu nichts. Ratschläge wie „lieber fünf kleine Listen“ sind gängige DJ-Praxis ohne Quelle.

## Prüfstand

**Geprüft am 23.12.2026 in Chrome:** Aufruf per `file://` ohne Server und ohne fremde Anfragen. Alle sieben Schritte über Liste und Knöpfe, in 3D, mit reduzierter Bewegung und ohne 3D-Unterstützung. Am Regal selbst mit simulierter Maus alle zwölf Cover, dazu Analyse, ×2, Sortieren und Liste. Falsche Wahl, volle Liste, zu schnelle Songs in der Liste, Zurückspringen. Im Rasterlabor hört das Regal auf zu spielen und umgekehrt, und der Regler trifft die richtige Stelle. Alle Schleifen sind genau acht Schläge lang und ohne Knacken am Übergang berechnet. Ansicht bei 1440, 1024, 820 und 375 Pixeln Breite.

**Nicht geprüft:** wie die Songs klingen und wie schwer das Mittippen und das Rasterlabor von Hand sind, denn niemand hat es angehört. Firefox, Safari, echte Handys, Touch am Regal, Screenreader. Kein Name und keine Übung wurde im jeweiligen Programm ausprobiert.
