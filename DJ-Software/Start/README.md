# Startseite: Leg auf

Der ganze Kurs liegt auf einer Platte. Jede Station ist eine Rille. Du setzt die Nadel auf, hörst ein kurzes Stück, das vorführt, worum es dort geht, und öffnest die Station von hier aus. Hast du sie geschafft, bekommt ihre Rille Farbe.

- **Zielgruppe:** alle, die den Kurs öffnen
- **Art:** Übersicht zum Anfassen

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der Ordner `DJ-Software` muss zusammenbleiben, weil alle Seiten `shared` benutzen. Stelle die Lautstärke zuerst niedrig ein.

## Bedienung

| Handgriff | Wirkung |
|---|---|
| Rille oder Nummer antippen | Nadel aufsetzen |
| auf der Platte ziehen | scratchen |
| daneben ziehen, Pfeiltasten | alles drehen |
| Tasten 1 bis 9 | Rille auswählen |
| Leertaste, Taste „Start“ | abspielen und anhalten |

Unter der Wahl des Programms geht es zum [Spickzettel](../Spickzettel/) und zur [Programmwahl](../Programmwahl/). Beide liegen nicht auf der Platte.

Am Ende einer Rille läuft die Nadel in die nächste. Jede Station verlinkt zurück auf ihre Rille, einmal oben und einmal unten bei „Dein Weg ans Pult“.

## Gut zu wissen

- **Die Stücke sind keine Aufnahmen.** Das Pult aus dem Kurs spielt sie live, mit denselben zwei Songs und denselben Reglern.

- **Der Lernstand liegt nur in deinem Browser.** Ein Häkchen hier gilt auch in der Station und umgekehrt.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/groove-pieces.js` | je Station ein Stück von 32 Schlägen: Handgriffe und Reglerkurven |
| `scripts/stem-piece.js` | mischt das Stück für die Rille „Stems“ vorab, weil die Decks nur ganze Songs spielen |
| `scripts/record-session.js` | Zustand der Nadel: ruht, schwenkt, spielt, wird festgehalten, läuft aus |
| `scripts/needle-sound.js` | Knistern und Aufsetzen der Nadel |
| `scripts/tonearm.js` | Maße des Tonarms, für 3D und flach |
| `scripts/turntable-parts.js`, `turntable.js` | Bauteile und Verhalten des Plattenspielers in 3D |
| `scripts/flat-player.js` | der Plattenspieler als Zeichnung |
| `scripts/track-list.js` | Rückseite der Hülle: alle Stationen als Liste |
| `scripts/app.js` | verbindet alles |

Die Stationen selbst stehen in [`shared/scripts/course.js`](../shared/scripts/course.js).

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein Bild für den ganzen Kurs, das man bedienen kann |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Arm schwenkt, Platte läuft an und aus, mit ruhiger Fassung |

## Prüfstand

**Geprüft am 23. und 24.12.2026 in Chrome:** Aufruf per `file://` ohne Server und ohne fremde Anfragen. Alle neun Rillen spielen, das zweite Deck setzt im Takt ein, und nach der letzten Rille hebt die Nadel ab. Der Übergang von Rille zu Rille, Stopp, Tasten, Häkchen und die Liste. Mit simulierter Maus alle neun Rillen in 3D, Scratchen und die Start-Taste. Links zu und von den Stationen. Früher Klick, bevor die Songs berechnet sind. Ansicht bei 1440, 1024, 820 und 375 Pixeln Breite, dazu flach.

**Nicht geprüft:** wie es klingt, denn niemand hat es angehört. Firefox, Safari, echte Handys, Touch auf der Platte, Screenreader.
