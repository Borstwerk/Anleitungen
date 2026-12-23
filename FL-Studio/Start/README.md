# Startseite als Drum-Machine

Startseite der FL-Studio-Anleitungen. Jede der 15 Stationen ist eine Taste und eine Spur in einem Song. Wer eine Station abhakt, schaltet ihre Spur frei.

- **Zielgruppe:** alle, die mit den FL-Studio-Anleitungen lernen, und Besucher, die sich die Sammlung ansehen
- **Art:** Übersicht und Navigation, spielbar
- **Stand:** 22.12.2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Bedienung

| Eingabe | Wirkung |
|---|---|
| Taste anklicken oder `1` bis `8`, `Q` bis `I` | Klang spielen, Station anzeigen |
| Gelbe Taste, „Abspielen“ oder Leertaste | Song starten und stoppen |
| Drehknopf ziehen oder Tempo-Regler | 90 bis 140 BPM |
| Mein Stand | nur die Spuren der erledigten Stationen. Ohne Häkchen oder nur mit Station 12 spielt die Kick, weil der Mix allein keine Spur ist |
| Fertiger Song | Takt für Takt kommt eine Station dazu, danach läuft der ganze Song |
| Gerät ziehen oder Pfeiltasten | rundum drehen und kippen, auch bis zur Rück- und Unterseite |
| Zurückdrehen oder Doppelklick neben die Tasten | Grundansicht |
| Flache Ansicht | gleiche Maschine ohne 3D, die Wahl gilt für alle Seiten |

Ein Zusatz in der Adresse wählt eine Taste vor, etwa `index.html#Sampling`. So führen die Stationen hierher zurück.

Die Häkchen speichert der Browser unter `flstart-v1`.

## Designrichtung

- **These:** Der Lernfortschritt ist der Song.
- **Ein auffälliges Element:** das 3D-Gerät. Alles andere bleibt flach und ruhig.
- **Farbe:** Senfgelb als Studiohintergrund, Aubergine als Gerät und Text. Die Tastenfarben zeigen die Themengruppen.
- **Schrift:** Anybody, schmal und schwer im Titel, breit auf dem Gerät. Schibsted Grotesk für Text.
- **Bewusst weggelassen:** Kartenraster, Farbverläufe, Einblendungen beim Scrollen, erfundene Zahlen.
- **Bewegung:** Tasten zeigen, welche Spur gerade klingt. Bei reduzierter Bewegung oder ohne WebGL 2 startet die flache Ansicht.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/device.js` | setzt das 3D-Gerät zusammen und bewegt es |
| `scripts/keypad.js` | Tasten als HTML, für flache Ansicht, Tastatur und Screenreader |
| `scripts/track-plan.js` | Liste der Stationen mit den Noten aus `shared/scripts/song.js` |
| `scripts/app.js` | verbindet alles |

Die Bauteile der Maschine, ihr Bildschirm und das Abspielen des Songs liegen als `machine-*.js` und `song-sequencer.js` in `shared/scripts`, weil [Entstehung](../Entstehung/) dieselbe Maschine zerlegt. Alles Übrige liegt in [`shared`](../README.md#gemeinsame-bausteine-in-shared), auch die Lizenzen fremder Bestandteile.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | Designrichtung, ein auffälliges Element statt vieler |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Zweck der Bewegung, reduzierte Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** Ansichten in 1440, 768 und 375 Pixel Breite. In 375 Pixel kein waagerechter Überlauf. Taste, Drehknopf und Start mit der Maus, Start und Stopp mit der Tastatur, Aufbau des Songs, „Mein Stand“ mit fünf Häkchen, Speichern des Lernstands. Drehen mit der Maus und mit „Zurückdrehen“, Ansicht von hinten, von der Seite und von unten.
- **Geprüft per Datei-Adresse:** Start der Seite in Chrome und Edge ohne Oberfläche. In Chrome zusätzlich reduzierte Bewegung und Betrieb ohne WebGL, beide zeigen die flache Ansicht.
- **Gemessen, nicht gehört:** Pegel jeder Spur und der Mischung. Der volle Mix und der Übergang in die Pause erreichen in der Messung höchstens 0,83 von 1 und übersteuern dort nicht. Ob der Song gut klingt, muss ein Mensch beurteilen.
- **Links:** Alle 17 Anleitungen sind unter den verlinkten Pfaden vorhanden.
- **Nicht geprüft:** Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.

## Offen

- Umstieg auf TypeScript, automatische Tests und Build. three.js wiegt hier etwa 2,2 MB, ein Build würde es verkleinern.
