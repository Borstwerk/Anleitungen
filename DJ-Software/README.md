# DJ-Software

Auflegen lernen, egal mit welchem Programm: VirtualDJ, djay Pro, rekordbox, Serato DJ Pro, Traktor Pro oder Mixxx. Die Handgriffe sind überall fast gleich, nur die Namen unterscheiden sich. Deshalb gibt es einen Kurs für alle und einen Umschalter für dein Programm.

**Ausgangslage:** kein festes Programm. Alle Namen stammen aus Handbüchern und Hilfeseiten der Hersteller, Stand Dezember 2026. In den Programmen selbst wurden sie nicht ausprobiert. Welche Version jeweils gemeint ist, steht bei den Quellen der Station. Die Übungen auf den Seiten gehen mit Maus und Tastatur, ganz ohne DJ-Programm und Controller.

Los geht es mit der [`index.html`](index.html) in diesem Ordner. Sie öffnet den Plattenspieler, auf dem jede Station eine Rille ist. Der ganze Ordner muss zusammenbleiben, weil alle Seiten `shared` benutzen. Stelle die Lautstärke zuerst niedrig ein.

## Anleitungen

| Anleitung | Inhalt |
|---|---|
| [Start](Start/) | Die Startseite: ein Plattenspieler mit neun Rillen. Nadel aufsetzen, hören, was eine Station lehrt, und sie von dort öffnen. Geschaffte Stationen färben ihre Rille |
| [Pult](Pult/) | Station 1: Ein leeres Pult baut sich Teil für Teil auf, und der Club füllt sich. Am fertigen Pult zeigen Wegweiser, welches Teil in welcher Station drankommt. Dazu ein Hörtest und die Namen aller Regler in sechs Programmen |
| [Musik](Musik/) | Station 2: Zwölf Platten im Regal analysieren, sortieren und in eine Liste legen, während ein Gast wartet. Dazu ein schiefes Taktraster zum Geraderücken |
| [Tempo](Tempo/) | Station 3: Zwei Läufer mit zusammengebundenen Beinen zeigen, ob zwei Songs im Takt sind. Tempo angleichen, anschieben, auf der Eins starten, Sync prüfen |
| [Uebergang](Uebergang/) | Station 4: Zwei Songs fahren als Züge nebeneinander, und die Gäste steigen um. Songteile erkennen, vorhören, den Bass tauschen, ausblenden. Ein Fahrtenschreiber prüft den ganzen Übergang |
| [Cues-Loops](Cues-Loops/) | Station 5: Ein Song liegt als Spielbrett da, und eine Figur geht hindurch. Fahnen stecken, im Takt springen, im Kreis laufen, mit dem Geist weiterlaufen. Dazu ein Song zum Umbauen |
| [Effekte](Effekte/) | Station 6: Ein Song steht vor dem Zerrspiegel, und du siehst, was neun Effekte aus ihm machen. Dazu ein Hörtest und vier Übergänge mit Fahrplan |
| [Songwahl](Songwahl/) | Station 7: Zwölf Songs stehen auf einer Tanzfläche, die zugleich eine Tonart-Uhr ist. Bring Paare zusammen, hilf mit einem Halbton nach und bau eine Polonaise. Dazu ein Hörtest und ein Abend in sechs Songs |
| [Stems](Stems/) | Station 8: Zwei Songs als Steckturm aus acht Teilen. Nimm den Kopf ab, setz ihn auf den anderen Song und bau im Laufen um. Dazu ein Hörtest und vier Handgriffe zum Vorspielen |
| [Erstes Set](Erstes-Set/) | Station 9: Eine Tonbandmaschine nimmt dein erstes Set auf, vier Songs und drei Wechsel. Du kannst es anhören und als WAV-Datei behalten. Dazu eine Packliste und Hilfe bei Pannen |
| [Spickzettel](Spickzettel/) | Zum Nachschlagen: Eine Fallblatttafel zeigt, wie eine Funktion in allen sechs Programmen heißt. Dazu ein Wörterbuch mit Suche, Tasten am Rechner, Faustregeln und ein Ausdruck |
| [Programmwahl](Programmwahl/) | Vor dem Kurs: Sechs Programme stehen auf einer Castingbühne mit Falltüren. Fünf Fragen klären, welches zu dir passt und was es kostet. Dazu eine Tabelle mit allen Ausgaben |

## Gut zu wissen

- Geprüft in Chrome unter Windows. Ohne 3D oder bei reduzierter Bewegung erscheint eine flache oder ruhige Ansicht.
- Noch nicht geprüft: Safari, Firefox, echte Handys und Screenreader. Die Klänge hat noch niemand angehört.
- Musik und Klänge berechnet der Browser selbst. Es sind keine fremden Aufnahmen dabei.
- Was genau geprüft wurde und was nicht, steht im README jeder Seite unter „Prüfstand“.

## Gemeinsame Bausteine in `shared`

| Datei | Aufgabe |
|---|---|
| `base.css` | Schriften, Farben, Knöpfe, Umschalter |
| `guide.css` | Aufbau einer Station: Bühne, Abschnitte, Listen, Übungen, Stationsübersicht |
| `scripts/studio.js` | legt den gemeinsamen Namensraum an |
| `scripts/course.js` | Stationen, Häkchen, Lernstand und der Weg zurück zur Platte |
| `scripts/record-disc.js` | die Kursplatte als Zeichnung und die Lage ihrer Rillen |
| `scripts/stem-parts.js`, `stem-loops.js`, `singer.js` | die acht Teile der beiden Songs, einzeln berechnet, samt Gesangsstimme |
| `scripts/control-curve.js` | Regler, die einer Kurve folgen, für Vorführungen |
| `scripts/programs.js` | die sechs Programme und der Umschalter, der sich deine Wahl merkt |
| `scripts/tour.js` | Rundgang in Schritten: was dran ist, wann ein Ziel erreicht ist, Anzeige auf der Seite |
| `scripts/names/` | je Station eine Datei: wie die Funktionen in den sechs Programmen heißen, dazu Besonderheiten. Die Station und der Spickzettel lesen dieselbe Datei |
| `scripts/name-table.js` | Liste „So heißt es bei dir“ |
| `scripts/ear-test.js` | Hörtest: Original und Veränderung vergleichen, dann raten |
| `scripts/desk-stage.js` | die fertige Bühne: verbindet Pult, Klang, Bildschirm und Gäste |
| `scripts/desk.js`, `desk-parts.js` | Verhalten und Bauteile des Pults in 3D, samt Aufbau |
| `scripts/key-row.js` | Tastenreihe vor einer 3D-Szene, mit Druck und Licht. Lange Wörter stehen schmal |
| `scripts/pointer-arrow.js` | der Pfeil, der auf das nächste Teil zeigt |
| `scripts/dance-floor.js` | die Gäste |
| `scripts/wave-screen.js` | zeichnet die Wellenformen |
| `scripts/mix-panel.js` | ein Regler des Pults als Schieber |
| `scripts/booth.js` | Stand aller Regler, Sync, verbindet Decks und Mischpult |
| `scripts/deck.js` | spielt, schleift, bremst, spult zurück und scratcht |
| `scripts/mixer.js`, `effect-units.js` | Klangregler, Filter, Lautstärke, Crossfader und die sechs Klangeffekte |
| `scripts/effect-list.js` | Texte und Namen der Effekte |
| `scripts/mix-check.js` | entscheidet, wie es den Gästen gefällt |
| `scripts/render-piece.js` | berechnet ein Stück Musik vorab |
| `scripts/tracks.js`, `render-tracks.js` | Noten und Teile der zwei Songs am Pult, Berechnung von Klang und Wellenform |
| `scripts/songs.js`, `song-loops.js` | die zwölf Songs aus der Kiste und ihre Schleifen, auf Wunsch nur der Beat |

**Eine neue Station anschließen:** in `course.js` Farbe, Kurztext und ihr Teil am Pult (`desk`) prüfen und `state: 'ready'` setzen, in [`Start/scripts/groove-pieces.js`](Start/scripts/groove-pieces.js) ein Stück für ihre Rille schreiben und oben auf der Seite die Links „Zur Platte“ auf `../Start/index.html#<Ordner>` und „Zum Pult“ auf `../Pult/index.html#<Ordner>` setzen.

Unverändert aus [`FL-Studio/shared`](../FL-Studio/shared/) kopiert, damit sich jeder Kurs allein weitergeben lässt: `base.css`, `storage.js`, `orbit.js`, `scene-kit.js`, `shapes.js`, `synth.js`, `loop-player.js`, `chips.js`, `stage3d.js` und `stage-view.js`. Wer dort einen Fehler behebt, übernimmt die Datei auch hier.

## Fremde Bestandteile

| Bestandteil | Version | Lizenz |
|---|---|---|
| [three.js](https://threejs.org/) | 0.188.0, mit `shared/vendor/build-three.sh` verpackt | MIT, [Lizenztext](shared/vendor/three.LICENSE) |
| [Anybody](https://github.com/Etcetera-Type-Co/Anybody) | Fontsource 5.3.1 | SIL OFL 1.1, [Lizenztext](shared/fonts/anybody.LICENSE) |
| [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk) | Fontsource 5.3.1 | SIL OFL 1.1, [Lizenztext](shared/fonts/schibsted-grotesk.LICENSE) |

Unabhängige Lernhilfe, nicht verbunden mit den Herstellern der genannten Programme.
