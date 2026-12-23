# FL Studio

Anleitungen zur Musikproduktion mit [FL Studio](https://www.image-line.com/fl-studio/) von Image-Line. Los geht es mit der [`index.html`](index.html) in diesem Ordner, sie öffnet die Startseite. Der ganze Ordner muss zusammenbleiben, weil alle Seiten `shared` benutzen.

Die Hörbeispiele starten per Klick. Stelle die Lautstärke zuerst niedrig ein.

**Ausgangslage:** FL Studio 2026 (26.2.2), deutsche Oberfläche unter macOS, teils Testversion mit All Plugins. Menünamen stehen meist auf Englisch wie im Handbuch. Wo Tastenkürzel vorkommen, lassen sie sich zwischen Mac und Windows umschalten. Das ist kein unter Windows nachgespielter Kurs.

## Anleitungen

| Anleitung | Inhalt |
|---|---|
| [Start](Start/) | Startseite als spielbare Drum-Machine, 15 Anleitungen als 15 Spuren eines Songs |
| [Grundkurs](Grundkurs/) | Puppenhaus mit fünf Fenstern: Jedes ist ein Fenster von FL Studio und spielt seinen Teil des Songs, am Ende steht eine WAV-Datei |
| [Projekte-organisieren](Projekte-organisieren/) | Koffer pro Song: einpacken, verreisen und hören, was fehlt, dazu Testversion, Dateinamen, Backups und Export |
| [Erster-Song](Erster-Song/) | Rakete mit Countdown: vier Spuren als Triebwerke, Bauplan mit MIDI-Dateien, Flugplan und neun Schritte bis zum fertigen Song |
| [Beats-Drums](Beats-Drums/) | der Takt als drehende Platte: Rhythmen legen, hören und vergleichen |
| [Akkorde-Melodien](Akkorde-Melodien/) | Tonleiter, Akkorde und Melodie an einem Selbstspielklavier mit laufender Papierrolle |
| [Sounddesign](Sounddesign/) | Synthesizer als Walzwerk: Oszillatoren, Filter und Hüllkurve formen ein sichtbares Klangband |
| [Arrangement](Arrangement/) | Song als Achterbahn: Abschnitte sind Türme aus Spuren, die Energiekurve ist das Gleis |
| [Genre-Projekte](Genre-Projekte/) | Trap, House und Lo-Fi als Modellbausatz: Jeder Bauschritt ist ein Teil, das seine Spur mitspielt |
| [Aufnahme](Aufnahme/) | Tonstudio mit singendem Gebiss: Abstand, Raum und Pegel hören, dazu Einrichtung für Mac und Windows |
| [Gesang-bearbeiten](Gesang-bearbeiten/) | Waschanlage für das Gebiss: sechs Effekte nacheinander hören, dazu Comping, Handgriffe und eine Kette zum Selberdrehen |
| [Plugins](Plugins/) | Pedalbrett mit sechs Tieren: Effekte wecken, umstecken und hören, dazu Stimmtricks und alle Plugins zum Nachschlagen |
| [Mischen](Mischen/) | Theaterbühne mit sechs Figuren: Ihr Platz ist Panorama und Lautstärke, dazu Aufgaben, Hörvergleiche, Lautheit und Export |
| [Sampling](Sampling/) | Klangbäckerei: Ein Brotlaib aus Klang wird geschnitten und neu belegt, dazu Schnittübung, Hörvergleiche, Werkzeuge und Rechte |
| [Remix](Remix/) | Tresor mit Zahlenschloss: Passen die Töne des Gesangs zu den Akkorden, geht die Tür auf, dazu drei Aufträge, Tonartsuche und sechs Handgriffe zum Hören |
| [Mashup](Mashup/) | Zwei Gebisse am Trapez: Auf jeder Eins treffen sie sich und übergeben den Bass, dazu acht Übergänge mit Reglerkurven, Rechner für Tempo und Tonart und eine Zählübung |
| [Spickzettel](Spickzettel/) | Riesentastatur mit Stepptänzer: Kürzel nachschlagen, üben, suchen und ausdrucken, für Mac und Windows |
| [Editionen](Editionen/) | Vier singende Matroschkas: Jede Edition steckt in der nächsten und bringt ihre Stimme mit, dazu Ziel-Wähler, Preise und Tipps zur Testversion |
| [Entstehung](Entstehung/) | Die Maschine der Startseite, in sechs Schichten zerlegt: Vision und Umsetzung, was schiefging und was ungeprüft ist |

## Ein Weg durch alle Stationen

- **Dein Song:** Am Ende jeder Station stehen die 16 Tasten der Maschine mit dem eigenen Stand. Erledigte Stationen sind gefüllt, ein Klick öffnet jede andere.
- **Song anhören** und **Alle Stationen** führen zur Startseite, dort ist die Taste dieser Station schon gewählt.
- **Gemeinsames Gedächtnis:** Häkchen, Mac oder Windows und die Wahl zwischen 3D und flacher Ansicht gelten überall. Alles liegt nur in deinem Browser. Wer dessen Daten löscht, löscht auch den Lernstand.

## Gemeinsame Bausteine in `shared`

| Datei | Aufgabe |
|---|---|
| `base.css` | Schriften, Farben, Knöpfe, Umschalter, Tasten der Maschine |
| `guide.css` | Aufbau einer Anleitung: Bühne, Abschnitte, Labor, Listen, Klaviatur, Aufgaben, Übungen, Dein Song |
| `scripts/stations.js` | Stationen, Gruppen und Links |
| `scripts/storage.js` | Speicher im Browser, für alle Einstellungen und Häkchen |
| `scripts/progress.js` | Lernstand, auch bei mehreren offenen Tabs |
| `scripts/learning-path.js` | Dein Song, vor und zurück im Lernpfad, auch für Seiten zum Nachschlagen |
| `scripts/synth.js` | Klangerzeugung und Mischpult |
| `scripts/recipes.js`, `patch.js`, `voice-engine.js` | Klangrezepte, ihre Rechenregeln und der Klangerzeuger, für Sounddesign und Genre-Projekte |
| `scripts/song.js` | Noten, Rhythmen und Ablauf des Songs, für Startseite und Arrangement |
| `scripts/song-sequencer.js` | spielt den Song Takt für Takt, für Startseite und Entstehung |
| `scripts/clock.js` | Taktgeber |
| `scripts/machine-layout.js`, `machine-parts.js` | Maße und Bauteile der Lernmaschine, für Startseite und Entstehung |
| `scripts/machine-keys.js`, `machine-display.js` | Druck und Leuchten ihrer Tasten, ihr Bildschirm |
| `scripts/orbit.js` | freie Drehung mit Schwung |
| `scripts/scene-kit.js` | Materialien, Tasten, Drehknöpfe, Aufdrucke und biegsame Bänder in 3D |
| `scripts/shapes.js` | Grundformen und Augen für 3D-Modelle, für Genre-Projekte und alle Stationen ab Aufnahme |
| `scripts/dentures.js`, `flat-dentures.js` | singendes Gebiss in 3D und flach, für die Stationen von Aufnahme bis Mischen und für Remix und Mashup |
| `scripts/singer.js` | berechnete Singstimme mit S-Lauten und Atmern, dazu Rauschen, das bei jeder Berechnung gleich ist |
| `scripts/backing.js` | Bassdrum und Flächen als Begleitung der Stimme |
| `scripts/audio-file.js` | eigene Aufnahme von der Festplatte lesen |
| `scripts/loop-player.js`, `waveform.js` | Aufnahmen in Schleife spielen und als Wellenform zeichnen |
| `scripts/stage3d.js` | Licht, Kamera, Zeigerbedienung |
| `scripts/stage-view.js` | 3D oder flach, Bildschleife, Leertaste und Pfeiltasten |
| `scripts/button-grid.js` | Raster aus Knöpfen mit Pfeiltasten |
| `scripts/chips.js` | Reihe kleiner Knöpfe zum Auswählen |
| `scripts/key-range.js`, `keyboard.js` | Aufteilung einer Klaviatur und Klaviatur aus Knöpfen |
| `scripts/course.js` | Mac oder Windows, Übungen, Station abschließen |
| `vendor/` | three.js als klassisches Skript |
| `fonts/` | Anybody und Schibsted Grotesk |

Die Skripte sind klassische Skripte mit einem gemeinsamen Objekt `Studio`. ES-Module laden Browser nicht per Doppelklick.

## Fremde Bestandteile

| Bestandteil | Version | Lizenz |
|---|---|---|
| [three.js](https://threejs.org/) | 0.188.0, mit `shared/vendor/build-three.sh` verpackt | MIT, `shared/vendor/three.LICENSE` |
| [Anybody](https://github.com/Etcetera-Type-Co/Anybody) | Fontsource 5.3.1 | OFL 1.1, `shared/fonts/anybody.LICENSE` |
| [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk) | Fontsource 5.3.1 | OFL 1.1, `shared/fonts/schibsted-grotesk.LICENSE` |

Keine Audiodateien. Die Seiten laden nichts aus dem Internet.

## Prüfstand des Lernpfads

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** von Station 1 bis 15 immer nur „Weiter“, dabei jede Seite ohne doppelte IDs. „Dein Song“ in 1440, 1024, 820 und 375 Pixel Breite. Häkchen aus einem zweiten Fenster, gemerkte Ansicht, vorgewählte Taste.
- **Speichern:** In allen 15 Stationen eine Einstellung geändert und neu geladen. Mit unbrauchbarem Speicherinhalt starten alle geprüften Seiten trotzdem.
- **Geprüft per Datei-Adresse:** alle 19 Seiten in Chrome ohne Oberfläche, mit 3D. Keine Fehler, keine doppelten IDs, kein Zugriff aufs Netz. Start, Mashup und Editionen zusätzlich aus einem entpackten ZIP in einem Ordner mit Leerzeichen.
- **Links:** Alle Verweise zwischen den Seiten und ihre Sprungmarken sind vorhanden.
- **Nicht geprüft:** andere Browser, echte Handys, Screenreader.
