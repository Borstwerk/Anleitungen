# Erstes Set: Band läuft

Station 9 und die letzte des Kurses. Eine Tonbandmaschine nimmt auf, was du auflegst: vier Songs, drei Wechsel, keine zwei Minuten. Die Spulen sind ihre Augen, und auf der rechten wächst dein Set in den Farben der Songs. Die Aufnahme darfst du behalten.

- **Zielgruppe:** wer die Stationen davor kennt und zum ersten Mal ein ganzes Set mitschneiden will
- **Art:** Tutorial zum Ausprobieren, dazu eine Packliste, Hilfe bei Pannen und eine Liste zum Nachschlagen
- **Danach kannst du:** den Pegel einer Aufnahme einstellen, im richtigen Moment wechseln, dich bei Pannen mit einem Loop retten und dein Set beim Anhören beurteilen

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der Ordner `DJ-Software` muss zusammenbleiben, weil alle Seiten `shared` benutzen. Stelle die Lautstärke zuerst niedrig ein.

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Rundgang | sieben Schritte: Pegel, erst das Band, Wechsel, Tempo, Panne, zurückspulen, dein Set. Danach freies Spiel mit eigener Songauswahl |
| Dein Band | die letzte Aufnahme anhören, zu jedem Wechsel springen, benennen und als WAV speichern |
| Wie viele Songs nimmst du mit? | Rechner für Länge, Spieldauer und Reserve |
| Wenn etwas schiefgeht | fünf Pannen und was du dann machst |
| So heißt es bei dir | fünf Angaben zum Aufnehmen in sechs Programmen, dazu je eine Besonderheit |
| Übungen | sechs Aufgaben bis zum ersten Set von dreißig Minuten |

## Gut zu wissen

- **Aufgenommen werden deine Handgriffe.** Anhören und Speichern berechnen die Musik daraus noch einmal. Ein Mikrofon ist nicht beteiligt.
- **Das Band liegt nur im Fenster.** Beim Neuladen ist es weg. Es fasst vier Minuten.
- **Die Songs sind stark gekürzt.** Jeder besteht aus 64 Schlägen mit Intro, Hauptteil und Outro.
- **„Wechsel“ wartet auf die nächste volle Acht.** Bis acht Prozent Unterschied gleicht „Überblenden“ das Tempo an, darüber stolpert es. Die Grenze ist für diese Seite gewählt, echte Programme erlauben mehr oder weniger.
- **„Loop“ fängt hier nur das Outro auf.** In deinem Programm geht das an jeder Stelle.
- **Faustregeln ohne Quelle:** halb so viele Songs in Reserve wie im Set, zwei Tempowechsel je Set und die Tipps bei Pannen.
- **Der Hinweis zum Hochladen ist keine Rechtsberatung.**

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/song-form.js` | Aufbau der gekürzten Songs, Arten von Wechseln, die Setliste |
| `scripts/loop-store.js` | berechnet die Schleifen der Songs und merkt sie sich |
| `scripts/clip.js` | spielt einen Song von Einstieg bis Ausstieg, live und beim Berechnen gleich |
| `scripts/tape-input.js` | Eingang des Bands: Pegel und hartes Abschneiden |
| `scripts/live-set.js` | Zustand beim Auflegen: Song, Wechsel, Loop, laufende Aufnahme |
| `scripts/judge.js` | beurteilt einen Wechsel: sauber, zu früh, zu spät, Stolpern oder Stille |
| `scripts/tape.js`, `tape-player.js` | berechnet ein Band, macht eine WAV-Datei daraus und spielt es ab |
| `scripts/demo-tape.js` | das Übungsband mit einem Fehler |
| `scripts/tour-steps.js` | Texte, Ausgangslage und Ziele der sieben Schritte |
| `scripts/reel-map.js`, `reel-fill.js` | Maße der Spulen und was darauf liegt, für 3D und Zeichnung |
| `scripts/machine-parts.js`, `machine.js` | Bauteile und Verhalten der Maschine in 3D |
| `scripts/flat-machine.js`, `set-list.js` | die Maschine als Zeichnung und die Setliste |
| `scripts/tape-panel.js`, `packing.js` | „Dein Band“ und der Rechner für die Songkiste |
| `scripts/app.js` | verbindet alles |

Die Songs selbst stehen in [`shared/scripts/songs.js`](../shared/scripts/songs.js) und `song-loops.js`.

Die Namen je Programm stehen in [`names/record-names.js`](../shared/scripts/names/record-names.js). Der [Spickzettel](../Spickzettel/) liest dieselbe Datei.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [tutorial](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/tutorial/SKILL.md) | jede Panne einmal gefahrlos erleben, dann das eigene Set ohne Hilfe |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Spulen drehen sich, das Band wandert, die Augen schauen zur nächsten Taste, mit ruhiger Fassung |

## Quellen

- VirtualDJ: [Record](https://www.virtualdj.com/manuals/virtualdj/settings/record.html)
- djay Pro für Mac: [Recording](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/recording/recording)
- [rekordbox 7.3.0, Handbuch](https://cdn.rekordbox.com/files/20261125175011/rekordbox7.3.0_manual_EN.pdf), Seiten 180 und 181, dazu [Fragen zum Streaming](https://rekordbox.com/en/support/faq/streaming-7/)
- Serato DJ Pro: [Recording Your Set](https://support.serato.com/hc/en-us/articles/202304734-Recording-Your-Set-with-Serato-DJ-Pro), [Recording Audio](https://support.serato.com/hc/en-us/articles/223459407-Recording-Audio) und [DJ Preferences](https://support.serato.com/hc/en-us/articles/223363407-DJ-Preferences), nur als Auszug aus der Suche gesehen
- Traktor Pro: [Recording in Internal Mixer Mode](https://support.native-instruments.com/support/solutions/articles/69000879501-recording-in-internal-mixer-mode-in-traktor), beschreibt Traktor Pro 2. Alles Weitere stammt aus dem Kapitel „Advanced Operation of Traktor“ im Online-Handbuch, nur als Auszug aus der Suche gesehen. Dessen Seite ist gesperrt, zum Nachlesen gibt es das [Handbuch zu Pro 4](https://docs.native-instruments.com/pdf-guides/traktor/Traktor-Pro-4-Manual-English-170724.pdf) (PDF, 17 MB), hier nicht ausgewertet
- Mixxx 2.6: [DJing with Mixxx](https://manual.mixxx.org/2.6/en/chapters/djing_with_mixxx.html)

„Noch nicht geprüft“ heißt: Die gelesenen Quellen sagen dazu nichts.

## Prüfstand

**Geprüft am 24.12.2026 in Chrome:** Aufruf per `file://` ohne Server und ohne fremde Anfragen. Alle sieben Schritte über Tasten in der flachen Ansicht, dazu die Fehlversuche: Musik vor dem Band, zu früher Wechsel, Stolpern, Stille und der falsche Wechsel auf dem Übungsband. Ein ganzes Set aus vier Songs aufgenommen, angehört und als WAV gespeichert. Die Datei ist lesbar, so lang wie das Band und nicht übersteuert. In 3D mit simulierter Maus Aufnahme, Musik ab, Stopp, Pegelregler und Drehen, auch mit reduzierter Bewegung. Leertaste, Songauswahl, Packrechner und alle sechs Programme. Ansicht bei 1440, 1024, 820 und 375 Pixeln Breite.

**Nicht geprüft:** wie es klingt, denn niemand hat es angehört. Firefox, Safari, echte Handys, Touch an der Maschine, Screenreader. Kein Name und keine Übung wurde im jeweiligen Programm ausprobiert.
