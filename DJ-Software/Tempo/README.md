# Zwei Songs, ein Tempo

Station 3 des Kurses. Zwei Läufer sind an einem Bein zusammengebunden, und jeder tritt im Takt seines Songs auf. Passt das Tempo nicht, spannt sich das Band, und beide stolpern. So siehst du, was du hören sollst.

- **Zielgruppe:** wer zwei Songs gleichzeitig laufen lassen will, ohne dass es holpert
- **Art:** Tutorial zum Ausprobieren, dazu eine Liste zum Nachschlagen
- **Danach kannst du:** hören, welcher Song schneller ist, das Tempo angleichen, Schläge zusammenschieben, auf der Eins starten und merken, wann Sync danebenliegt

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der Ordner `DJ-Software` muss zusammenbleiben, weil alle Seiten `shared` benutzen. Stelle die Lautstärke zuerst niedrig ein. Mit Kopfhörern sind die zwei Songs leichter zu trennen: A liegt links, B rechts.

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Rundgang | sieben Schritte: stolpern lassen, nach Gehör raten, Tempo angleichen, anschieben, auf der Eins starten, ohne Zahlen mischen, Sync und seine Grenzen |
| Wie genau muss es sein? | zwei Reihen von Schlägen zeigen, wie lange ein kleiner Tempounterschied gut geht |
| So heißt es bei dir | acht Funktionen und ihre Namen in sechs Programmen, dazu je eine Besonderheit |
| Übungen | sechs Aufgaben im eigenen Programm |

## Gut zu wissen

- **Von B läuft nur der Beat.** Bass und Akkorde fehlen, damit sich die Tonarten nicht reiben. Darum geht es erst in Station 7.
- **Ein Druck auf „anschieben“ rückt B um ein Zwanzigstel eines Schlags.** In echten Programmen bestimmst du die Länge, indem du die Taste hältst.
- **Der letzte Song hat mit Absicht ein schiefes Raster.** Sync legt die Striche übereinander, die Schläge nicht.
- **Die Grenzen sind für diese Seite festgelegt.** Bis 0,07 Schläge Versatz gilt als zusammen, ab 0,2 wird gestolpert. Das sind keine Messwerte aus einem Programm.
- **Alles geht auch ohne 3D.** Dann zeigt nur die Tafel mit den zwei Wellenformen, was passiert.
- **Der Stand bleibt erhalten,** aber nur in deinem Browser. Jeder Schritt lässt sich über seine Nummer wiederholen.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/pair.js` | die zwei Songs: Tempo, Schub, Sync und Versatz |
| `scripts/pace-check.js` | beobachtet, ob und wie lange beide im Gleichschritt sind |
| `scripts/tour-steps.js` | Texte, Songs und Ziele der sieben Schritte |
| `scripts/track-parts.js`, `track.js` | Bauteile und Bewegung der Laufbahn in 3D |
| `scripts/phase-board.js` | die Tafel mit Wellenformen und Versatz |
| `scripts/step-controls.js` | dieselbe Bedienung als Knöpfe und Schieber |
| `scripts/drift-lab.js` | die zwei Reihen von Schlägen |
| `scripts/app.js` | verbindet alles |

Songs, Decks und Rundgang kommen aus [`shared`](../README.md#gemeinsame-bausteine-in-shared).

Die Namen je Programm stehen in [`names/tempo-names.js`](../shared/scripts/names/tempo-names.js). Der [Spickzettel](../Spickzettel/) liest dieselbe Datei.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [tutorial](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/tutorial/SKILL.md) | erst das Problem erleben, dann ein Handgriff pro Schritt, am Ende ohne Hilfe |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | die Bewegung ist die Erklärung: Jeder Schritt fällt auf einen Schlag, mit ruhiger Fassung |

## Quellen

- VirtualDJ: [Basic Controls](https://virtualdj.com/manuals/virtualdj/interface/decks/deckbasics.html), [Optionen](https://virtualdj.com/manuals/virtualdj/appendix/optionslist.html)
- djay Pro für Mac: [BPM and beat sync](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/mixing-basics/sync), [Mixing tracks](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/mixing-basics/mixing-tracks), [Key lock](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/key/key-lock), [Settings, Decks](https://help.algoriddim.com/user-manual/djay-pro-mac/settings/decks), [Waveform](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/waveforms/understanding-the-waveform)
- [rekordbox 7.3.0, Handbuch](https://cdn.rekordbox.com/files/20261125175011/rekordbox7.3.0_manual_EN.pdf), unter anderem Seite 169 zu Beat Sync
- Serato DJ Pro: [SYNC with Serato DJ](https://support.serato.com/hc/en-us/articles/203056994-SYNC-with-Serato-DJ), [Mixing](https://support.serato.com/hc/en-us/articles/360000067636-Mixing), [Virtual Deck](https://support.serato.com/hc/en-us/articles/224966387-Virtual-Deck), [Software Overview 4.0](https://support.serato.com/hc/en-us/articles/14173738028175-Software-Overview-Serato-DJ-Pro-4-0). Diese Seiten lehnen automatische Abrufe ab und wurden nur als Auszug aus der Suche gesehen.
- Traktor Pro: [Overview](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/traktor-overview), [Preferences](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/preferences)
- Mixxx 2.5: [User Interface](https://manual.mixxx.org/2.5/en/chapters/user_interface.html), [Djing with Mixxx](https://manual.mixxx.org/2.5/en/chapters/djing_with_mixxx.html)

„Noch nicht geprüft“ heißt: Die gelesenen Quellen sagen dazu nichts. Übungstipps wie „erst das Tempo, dann der Schubs“ sind gängige DJ-Praxis ohne Quelle.

## Prüfstand

**Geprüft am 23.12.2026 in Chrome:** Aufruf per `file://` ohne Server und ohne fremde Anfragen. Alle sieben Schritte über Knöpfe und Schieber, in 3D, mit reduzierter Bewegung und ohne 3D-Unterstützung. Am Laufband selbst mit simulierter Maus alle Tasten und der Tempo-Schieber. Falsch geraten, Schub ohne laufenden Song, Start auf dem falschen Schlag, schnelle Wechsel zwischen Paaren. Sync legt die Schläge ohne messbaren Versatz übereinander und beim schiefen Raster genau um den eingebauten Fehler daneben. Ansicht bei 1440, 1024, 820 und 375 Pixeln Breite.

**Nicht geprüft:** wie die Paare klingen und wie schwer Raten, Anschieben und Mischen ohne Zahlen von Hand sind, denn niemand hat es angehört. Firefox, Safari, echte Handys, Touch am Laufband, Screenreader. Kein Name und keine Übung wurde im jeweiligen Programm ausprobiert.
