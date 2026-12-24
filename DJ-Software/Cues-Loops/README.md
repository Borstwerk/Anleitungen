# Cues und Loops

Station 5 des Kurses. Ein Song liegt als Spielbrett da, und eine Figur geht Schlag für Schlag hindurch. Du steckst Fahnen hinein, springst zu ihnen, zäunst ein Stück ein und lässt die Figur darin im Kreis laufen.

- **Zielgruppe:** wer einen einfachen Übergang schafft und jetzt mehr aus einem Song machen will
- **Art:** Tutorial zum Ausprobieren, dazu eine Liste zum Nachschlagen
- **Danach kannst du:** Startplatz und Hot Cues setzen, im Takt springen, Loops ein- und ausschalten, Slip erklären und mit einem Loop Zeit für den nächsten Song gewinnen

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der Ordner `DJ-Software` muss zusammenbleiben, weil alle Seiten `shared` benutzen. Stelle die Lautstärke zuerst niedrig ein.

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Rundgang | sieben Schritte: CUE, Hot Cues, Quantize, Loop, Loop halbieren, Slip, mit einem Loop Zeit gewinnen |
| Bau den Song um | Teile des Songs neu anordnen, anhören und sehen, wo du dafür springen oder loopen müsstest |
| So heißt es bei dir | neun Funktionen und ihre Namen in sechs Programmen, dazu je eine Besonderheit |
| Übungen | sechs Aufgaben im eigenen Programm |

## Gut zu wissen

- **Ein Feld ist ein Schlag, eine Zeile ein Teil.** Die vier Zeilen sind dieselben vier Teile wie die Wagen in [Station 4](../Uebergang/).
- **Fahnen heißen im Programm Hot Cues oder Cue Points.** Der Magnet ist Quantize, der Zaun ein Loop, der Geist gehört zu Slip.
- **Eine Fahne startet hier auch einen stehenden Song.** Viele Programme spielen im Stand nur, solange du die Taste hältst.
- **Mit Magnet bleibt der Takt beim Springen erhalten.** Drückst du etwas zu früh oder zu spät, landet die Figur genauso weit neben der Fahne.
- **Ein umgebauter Song hat höchstens zwölf Blöcke.** Ein Block dauert vier Takte.
- **Alles geht auch ohne 3D.** Dann siehst du das Brett von oben.
- **Geschaffte Schritte bleiben gespeichert,** aber nur in deinem Browser. Fahnen und umgebaute Songs sind nach dem Neuladen weg.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/walk.js` | der Spaziergang: Startplatz, Fahnen, Magnet, Loop, Slip |
| `scripts/hopper.js` | wo eine Figur steht und wie sie hüpft und springt |
| `scripts/walk-view.js` | übersetzt den Stand für beide Ansichten |
| `scripts/tour-steps.js` | Texte, Startstellung und Ziele der sieben Schritte |
| `scripts/board-parts.js`, `game-board.js` | Bauteile und Bewegung des Bretts in 3D |
| `scripts/flat-board.js` | die flache Ansicht |
| `scripts/step-controls.js` | dieselben Tasten als gewöhnliche Knöpfe |
| `scripts/song-edit.js`, `edit-panel.js` | der umgebaute Song: Reihenfolge, Klang und Bedienung |
| `scripts/app.js` | verbindet alles |

Songs, Decks, Tastenreihe, Gäste und Rundgang kommen aus [`shared`](../README.md#gemeinsame-bausteine-in-shared).

Die Namen je Programm stehen in [`names/cue-names.js`](../shared/scripts/names/cue-names.js). Der [Spickzettel](../Spickzettel/) liest dieselbe Datei.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [tutorial](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/tutorial/SKILL.md) | jeder Handgriff einzeln, am Ende ein Fall aus der Praxis |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | die Bewegung ist die Erklärung: Sprung, Kreis und Geist sind zu sehen, mit ruhiger Fassung |

## Quellen

- VirtualDJ: [Pads](https://virtualdj.com/manuals/virtualdj/interface/decks/decksadvanced/pads.html), [Loops](https://virtualdj.com/manuals/virtualdj/interface/decks/decksadvanced/loops.html), [Deck](https://virtualdj.com/manuals/virtualdj/interface/decks/deckbasics.html), [Optionen](https://virtualdj.com/manuals/virtualdj/appendix/optionslist.html)
- djay Pro für Mac: [Cue points](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/cue-points/cue-points), [Start CUE](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/cue-points/start-cue), [Magic Cue Points](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/cue-points/magic-cue-points), [Loops](https://help.algoriddim.com/user-manual/djay-pro-mac/performance-tools/tools-bar/loops), [Beat Jump](https://help.algoriddim.com/user-manual/djay-pro-mac/performance-tools/tools-bar/beat-jump), [Slip mode](https://help.algoriddim.com/user-manual/djay-pro-mac/performance-tools/tools-bar/slip-mode)
- [rekordbox 7.3.0, Handbuch](https://cdn.rekordbox.com/files/20261125175011/rekordbox7.3.0_manual_EN.pdf), unter anderem Seite 100 bis 103 zu Loops und Hot Cues, Seite 168 zu Slip, Seite 170 zu Beat Jump
- Serato DJ Pro: [Quantize](https://support.serato.com/hc/en-us/articles/225122628-Quantize), [Looping](https://support.serato.com/hc/en-us/articles/226513188-Looping), [Software Overview](https://support.serato.com/hc/en-us/articles/14173738028175-Software-Overview-Serato-DJ-Pro-4-0), [Reloop ELITE Quickstart Guide](https://support.serato.com/hc/en-us/articles/10173625635215-Reloop-ELITE-Quickstart-Guide) für „Temp Cue“. Diese Seiten lehnen automatische Abrufe ab und wurden nur als Auszug aus der Suche gesehen.
- Traktor Pro: [Overview](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/traktor-overview), [Basic Usage Tutorials](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/basic-usage-tutorials)
- Mixxx 2.5: [User Interface](https://manual.mixxx.org/2.5/en/chapters/user_interface.html), [Djing with Mixxx](https://manual.mixxx.org/2.5/en/chapters/djing_with_mixxx.html)

„Noch nicht geprüft“ heißt: Die gelesenen Quellen sagen dazu nichts. Einen Loop vor dem Höhepunkt zu halbieren und mit einem Loop am Ende Zeit zu gewinnen, ist gängige DJ-Praxis. Das Handbuch von djay nennt beides als Zweck von Loops, die genaue Schrittfolge hier ist eigene Auswahl.

## Prüfstand

**Geprüft am 23.12.2026 in Chrome:** Aufruf per `file://` ohne Server und ohne fremde Anfragen. Alle sieben Schritte über die Knöpfe, in 3D. Dieselben Schritte noch einmal mit reduzierter Bewegung und ohne 3D-Unterstützung. Dabei auch falsche Wege: Startplatz im Laufen, Fahne an der falschen Stelle, Höhepunkt verpasst, Loop vor Slip, Song A zu Ende. Am 3D-Brett mit simulierter Maus alle zwölf Tasten außer Fahne 1. Sprung, Loop und Slip landen rechnerisch auf dem Schlag. Der umgebaute Song hat an den Schnitten keine Sprünge in der Wellenform. Ansicht bei 1440, 1024, 820 und 375 Pixeln Breite.

**Nicht geprüft:** wie Sprünge, Loops und der umgebaute Song klingen, denn niemand hat sie angehört. Firefox, Safari, echte Handys, Touch am Brett, Screenreader. Kein Name und keine Übung wurde im jeweiligen Programm ausprobiert.
