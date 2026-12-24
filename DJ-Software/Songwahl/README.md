# Welche Songs zusammenpassen

Station 7 des Kurses. Die zwölf Songs aus der Kiste stehen als Gäste auf einer runden Tanzfläche. Du bittest zwei in die Mitte und hörst und siehst, ob sie sich mögen. Die Tanzfläche ist zugleich die Tonart-Uhr, nach der DJ-Programme passende Songs suchen.

- **Zielgruppe:** wer zwei Songs mischen kann und wissen will, welche zwei
- **Art:** Tutorial zum Ausprobieren, dazu eine Liste zum Nachschlagen
- **Danach kannst du:** Zahlen wie 8A lesen, passende Tonarten und Tempi finden, mit einem Halbton nachhelfen und Songs für einen Abend reihen

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der Ordner `DJ-Software` muss zusammenbleiben, weil alle Seiten `shared` benutzen. Stelle die Lautstärke zuerst niedrig ein.

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Rundgang | sieben Schritte: Reibung hören, die Uhr, gleiche Zahl, Nachbarn, Tempo, Halbton, Polonaise |
| Passt das? | Hörtest mit Paaren, deren Tonart du nicht siehst |
| Ein Abend in sechs Songs | Songs tauschen, bis die Kurve der Energie stimmt, und den Abend anspielen |
| So heißt es bei dir | sechs Funktionen und ihre Namen in sechs Programmen, dazu je eine Besonderheit |
| Übungen | sechs Aufgaben im eigenen Programm |

## Gut zu wissen

- **Der zweite Song läuft ohne Bass und Bassdrum,** wie in einem Übergang. So hörst du die Akkorde gegeneinander.
- **In den Schritten 1 bis 4 und 6 laufen alle mit 120 BPM,** damit nur die Tonart zählt. Sonst gilt das echte Tempo.
- **Tempo und Tonart werden neu berechnet,** nicht am fertigen Klang verbogen. Ein DJ-Programm klingt beim Verschieben etwas rauer.
- **Ein Paar zählt erst, wenn es kurz zu hören war.** Durchklicken hilft also nicht.
- **Zwei Felder Abstand oder schräg gegenüber** bewertet die Seite als „fast Nachbarn“, weder richtig noch falsch.
- **Faustregeln ohne Quelle:** höchstens sechs Prozent Tempounterschied, die Energie der zwölf Songs und was zu welcher Stunde passt.
- **Die Paare im Hörtest sind ausgesucht.** Für alle Paare wurde berechnet, wie viele Akkordtöne nicht zur Tonart des anderen gehören und wie rau die Obertöne aufeinandertreffen. Übrig blieben die deutlichen Fälle, rechnerisch und nicht nach Gehör.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/key-clock.js` | Regeln: welche Tonarten und Tempi zusammenpassen, Verschieben um Halbtöne |
| `scripts/party.js` | Zustand: wer in der Mitte steht, Verschiebung, Polonaise |
| `scripts/pair-player.js` | spielt einen oder zwei Songs auf gemeinsamem Taktanfang |
| `scripts/tour-steps.js` | Texte, Ausgangslage und Ziele der sieben Schritte |
| `scripts/ring-map.js` | Aufteilung der Uhr, für 3D und flach |
| `scripts/ring-parts.js`, `ring.js` | Bauteile und Verhalten der Tanzfläche in 3D |
| `scripts/flat-ring.js`, `guest-list.js` | die Uhr als Zeichnung und die Songs als Liste |
| `scripts/key-ear-test.js` | der Hörtest |
| `scripts/evening.js` | der Abend in sechs Songs |
| `scripts/app.js` | verbindet alles |

Die Songs stehen in [`shared/scripts/songs.js`](../shared/scripts/songs.js). Jede Tonart darf dort nur einmal vorkommen, sonst stehen zwei Gäste auf demselben Feld.

Die Namen je Programm stehen in [`names/key-names.js`](../shared/scripts/names/key-names.js). Der [Spickzettel](../Spickzettel/) liest dieselbe Datei.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [tutorial](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/tutorial/SKILL.md) | erst das Problem hören, dann die Regel, nach jedem Schritt ein sichtbares Ergebnis |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Gäste gehen an ihren Platz, die Uhr bekommt Feld für Feld Farbe, mit ruhiger Fassung |

## Quellen

- VirtualDJ: [Harmonic Mixing](https://virtualdj.com/wiki/harmonicmixing.html), [File List](https://virtualdj.com/manuals/virtualdj/interface/browser/filelist.html), [Optionen](https://virtualdj.com/manuals/virtualdj/appendix/optionslist.html)
- djay Pro für Mac: [Mixing in key](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/key/mixing-in-key), [Matching and changing key](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/key/matching-and-changing-key), [Settings](https://help.algoriddim.com/user-manual/djay-pro-mac/settings/library)
- [rekordbox 7.3.0, Handbuch](https://cdn.rekordbox.com/files/20261125175011/rekordbox7.3.0_manual_EN.pdf), Seiten 32, 81, 130, 171 und 233
- Serato DJ Pro: [Expansions](https://serato.com/dj/pro/expansions), nur als Auszug aus der Suche gesehen
- Traktor Pro: [Basic Usage Tutorials](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/basic-usage-tutorials). Von dort stammt auch der Rat, höchstens zwei Halbtöne zu verschieben.
- Mixxx 2.5: [User Interface](https://manual.mixxx.org/2.5/en/chapters/user_interface.html), [Library](https://manual.mixxx.org/2.5/en/chapters/library.html), [DJing With Mixxx](https://manual.mixxx.org/2.5/en/chapters/djing_with_mixxx.html)

Die Regeln „gleiche Zahl“ und „eine Zahl daneben“ stehen bei VirtualDJ und djay. „Noch nicht geprüft“ heißt: Die gelesenen Quellen sagen dazu nichts.

## Prüfstand

**Geprüft am 23.12.2026 in Chrome:** Aufruf per `file://` ohne Server und ohne fremde Anfragen. Alle sieben Schritte über Liste und Knöpfe mit reduzierter Bewegung, dazu 3D mit simulierter Maus an allen zwölf Gästen. Falsche Paare, zu langsame Songs und eine Sackgasse in der Polonaise, Grenze beim Verschieben. Hörtest, der ganze Abend mit Anspielen, und dass immer nur ein Teil der Seite spielt. Die Tonarten aller zwölf Songs stimmen mit ihren Zahlen überein. Ansicht bei 1440, 1024, 820 und 375 Pixeln Breite, dazu flach.

**Nicht geprüft:** wie die Paare klingen und wie schwer der Hörtest ist, denn niemand hat es angehört. Firefox, Safari, echte Handys, Touch an der Tanzfläche, Screenreader. Kein Name und keine Übung wurde im jeweiligen Programm ausprobiert.
