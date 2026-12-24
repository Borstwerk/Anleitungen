# Stems: Kopf hoch

Station 8 des Kurses. Zwei Songs sind in je vier Teile zerlegt und stehen als Steckturm da: Trommel, Bassbauch, Tasten und ein singender Kopf. Was auf dem Turm steckt, ist zu hören. So setzt du den Kopf des einen Songs auf den Körper des anderen und baust einen Übergang im Laufen um.

- **Zielgruppe:** wer Übergänge mit dem Klangregler kennt und wissen will, was Stems besser können
- **Art:** Tutorial zum Ausprobieren, dazu eine Liste zum Nachschlagen
- **Danach kannst du:** Gesang, Musik, Bass und Schlagzeug einzeln wegnehmen, ein Mashup bauen, Reste einer Trennung hören und Stück für Stück in den nächsten Song wechseln

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der Ordner `DJ-Software` muss zusammenbleiben, weil alle Seiten `shared` benutzen. Stelle die Lautstärke zuerst niedrig ein.

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Rundgang | sieben Schritte: Kopf ab, einzeln hören, Krümel, Regler oder Stem, acht Teile, Mashup, Umbau |
| Wer fehlt? | Hörtest: Welches der vier Teile ist verschwunden? |
| Vier Handgriffe für den Abend | vier Abläufe zum Vorspielen, mit Fahrplan und gezeichnetem Turm |
| So heißt es bei dir | sechs Funktionen und ihre Namen in sechs Programmen, dazu je eine Besonderheit |
| Übungen | sechs Aufgaben im eigenen Programm |

## Gut zu wissen

- **Hier wird nichts getrennt.** Die Teile entstehen einzeln im Browser. Deshalb klingen sie sauberer als in jedem DJ-Programm.
- **„Wie im Programm“ ist nachgestellt.** Weggenommene Teile laufen dann sehr leise und ohne Tiefen weiter. Wie stark die Reste wirklich sind, hängt von Song und Programm ab.
- **Der Gesang hat keinen Text.** Er ist eine berechnete Stimme, die auf Vokalen singt.
- **Beide Songs laufen mit 124 BPM.** Auch das wurde neu berechnet und nicht am fertigen Klang verbogen.
- **Der Umbau in Schritt 7 wartet auf die nächste Eins** und danach mindestens zwei Takte.
- **Faustregeln ohne Quelle:** ein Bass und eine Stimme, und Stems ohne Begleitung nur kurz stehen lassen.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/stem-player.js` | spielt alle Teile im selben Takt und schaltet sie hörbar oder stumm |
| `scripts/stack.js` | Zustand: was auf dem Turm steckt und welches Teil auf seinen Tausch wartet |
| `scripts/tour-steps.js` | Texte, Ausgangslage und Ziele der sieben Schritte |
| `scripts/tower-map.js` | Plätze und Höhen, für 3D und Zeichnung |
| `scripts/tower-parts.js`, `tower.js` | Bauteile und Verhalten des Turms in 3D |
| `scripts/flat-tower.js`, `part-list.js` | der Turm als Zeichnung und die Teile als Tasten |
| `scripts/missing-tasks.js` | Aufgaben des Hörtests |
| `scripts/recipes.js`, `recipe-panel.js` | die vier Handgriffe und ihr Fahrplan |
| `scripts/app.js` | verbindet alles |

Die acht Teile entstehen in [`shared/scripts/stem-loops.js`](../shared/scripts/stem-loops.js), die Stimme in [`singer.js`](../shared/scripts/singer.js). Beide braucht auch die Startseite.

Die Namen je Programm stehen in [`names/stem-names.js`](../shared/scripts/names/stem-names.js). Der [Spickzettel](../Spickzettel/) liest dieselbe Datei.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [tutorial](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/tutorial/SKILL.md) | erst wegnehmen und hören, dann der Fachbegriff, nach jedem Schritt ein hörbares Ergebnis |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Teile hüpfen auf den Turm, der Kopf singt mit, zu viele Teile wackeln, mit ruhiger Fassung |

## Quellen

- VirtualDJ: [Stems 2.0](https://virtualdj.com/manuals/virtualdj/interface/stems2.html)
- djay Pro für Mac: [Neural Mix bar](https://help.algoriddim.com/user-manual/djay-pro-mac/performance-tools/stems/neural-mix-bar)
- [rekordbox 7.3.0, Handbuch](https://cdn.rekordbox.com/files/20261125175011/rekordbox7.3.0_manual_EN.pdf), Seiten 214 bis 216
- Serato DJ Pro: [Using Stems](https://support.serato.com/hc/en-us/articles/5700921209615-Using-Stems) und [Stems](https://support.serato.com/hc/en-us/articles/7645256113551-Stems), nur als Auszug aus der Suche gesehen, die Seiten ließen sich nicht abrufen
- Traktor Pro: [Working with Stems](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/advanced-usage-tutorials) und [How to mix with stems](https://www.native-instruments.com/blogs/blog/how-to-mix-stems)
- Mixxx 2.6: [Ankündigung vom 21.12.2026](https://mixxx.org/news/2026-12-21-mixxx-2_6-released/) und [User Interface](https://manual.mixxx.org/2.6/en/chapters/user_interface.html)

„Noch nicht geprüft“ heißt: Die gelesenen Quellen sagen dazu nichts.

## Prüfstand

**Geprüft am 24.12.2026 in Chrome:** Aufruf per `file://` ohne Server und ohne fremde Anfragen. Alle sieben Schritte über Tasten in der flachen Ansicht, die ersten sechs auch mit reduzierter Bewegung. In 3D mit simulierter Maus alle acht Teile, Drehen und Zurückdrehen, die Trommel auch mit simuliertem Fingertipp. Der Tausch in Schritt 7 landet auf der Eins. Hörtest und ein Handgriff ganz, und dass immer nur ein Teil der Seite spielt. Tonhöhen der Stimmen und Pegel gemessen: Auch mit allen acht Teilen übersteuert nichts. Ansicht bei 1440, 1024, 820 und 375 Pixeln Breite.

**Nicht geprüft:** drei der vier Handgriffe bis zum Ende. Wie es klingt, vor allem die Stimmen und die nachgestellten Krümel, denn niemand hat es angehört. Firefox, Safari, echte Handys, Touch am Turm, Screenreader. Kein Name und keine Übung wurde im jeweiligen Programm ausprobiert.
