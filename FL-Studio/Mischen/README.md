# Mischen und Mastern

Station 12 des Lernpfads. Die Mischung ist eine kleine Theaterbühne mit sechs Figuren. Wo eine Figur steht, so klingt sie: seitlich ist Panorama, vorn ist laut. Übersteuert der Master, glüht die Sonne in der Kulisse.

- **Zielgruppe:** Einsteiger mit einem fertigen Beat, der noch nach Durcheinander klingt
- **Art:** Erklärung zum Ausprobieren und How-to
- **Stand:** 22.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Mischbühne | sechs Spuren mit Lautstärke, Panorama, Low-Cut, Kompressor und Hall, dazu Master mit Limiter und Mono, Spitze und Lautheit |
| Räum die Bühne auf | sechs Aufgaben, die sich selbst prüfen |
| Acht Schritte | Reihenfolge vom Aufräumen bis zum Export |
| Hör den Unterschied | Low-Cut, Kompressor, Sidechain, Hall und Mono-Test im Vergleich |
| Wer wohnt wo? | Tonbereiche zum Anhören und der Platz jeder Spur |
| Lauter klingt besser. Leider. | Lautstärkefalle und zwei Master, auf Wunsch angeglichen wie beim Streaming |
| So geht es in FL Studio | sieben Aufgaben für Mac und Windows, Tabelle der Dateiformate |
| Bevor du auf Export drückst | zwölf Punkte zum Abhaken |

## Gut zu wissen

- **FL Cloud Mastering:** Das Preset „Default“ ist in FL Cloud Free enthalten, das zu jeder Lizenz gehört.
- **Master-Regler:** Er sitzt wie in FL Studio hinter dem Limiter und kann danach noch übersteuern.
- **Lautheit:** Sie wird für die ganze Schleife nach ITU-R BS.1770 berechnet, nicht laufend geschätzt.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/tracks.js` | Spuren, Regelbereiche, die Mischungen „Chaos“ und „Vorschlag“ |
| `scripts/mix-store.js` | merkt sich die Mischung |
| `scripts/stems.js` | berechnet die sechs Tonspuren |
| `scripts/mix-desk.js` | das Mischpult, live und im Voraus berechnet |
| `scripts/loudness.js` | misst Spitze und Lautheit |
| `scripts/mix-tasks.js` | die sechs Aufgaben und ihre Prüfung |
| `scripts/examples.js` | Klänge der Hörvergleiche |
| `scripts/crowd.js` | schiebt Figuren auseinander, die denselben Platz wollen |
| `scripts/figures.js`, `stage-parts.js`, `mix-stage.js` | Figuren, Bauteile und Verhalten der 3D-Bühne |
| `scripts/flat-stage.js` | flache Ansicht |
| `scripts/mix-panel.js` | Regler, Messwerte und Aufgabenliste |
| `scripts/frequency-map.js`, `master-view.js` | Frequenzkarte und Vergleich der Master |
| `scripts/app.js` | verbindet alles |

Eine weitere Aufgabe braucht nur einen Eintrag in `mix-tasks.js`.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Bewegung zeigt Pegel, Stummschaltung und Platz, ruhige Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

Am 22.12.2026 abgeglichen.

Aus dem [Handbuch von FL Studio](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/):

- [Levels, Mixing & Clipping](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/mixer_levelsandmixing.htm)
- [Mixer Explained](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/mixer.htm)
- [Fruity Parametric EQ 2](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Parametric%20EQ%202.htm)
- [Fruity Limiter](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Limiter.htm)
- [Emphasizer](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Emphasizer.htm)
- [Emphasis](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Emphasis.htm)
- [Wave Candy](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Wave%20Candy.htm)
- [Exporting & Rendering](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/fformats_save_export.htm)
- [File Menu](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/menu_file.htm)

Andere:

- [Spotify: Loudness normalization](https://support.spotify.com/us/artists/article/loudness-normalization/)
- [ITU-R BS.1770](https://www.itu.int/rec/R-REC-BS.1770/), die Filterwerte der Messung sind aus dem Gedächtnis eingesetzt und mit einem Prüfton kontrolliert, siehe Prüfstand

Reihenfolge der Schritte, Frequenzbereiche, Grenzen der Aufgaben und das Ziel von −14 bis −10 LUFS sind Erfahrungswerte.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 1024, 820 und 375 Pixel Breite, kein waagerechter Überlauf der Seite. Auf dem Handy lässt sich nur die Frequenzkarte seitlich schieben. An der Bühne Figur ziehen, Limiter, Mono, Gain, Start, Drehen und Rückseite. Regler, Solo, Leertaste, flache Ansicht mit Verschieben, alle Hörbeispiele, Speichern und Laden, doppelte IDs.
- **Aufgaben:** „Chaos“ löst keine der sechs, „Vorschlag“ alle.
- **Bisherige Anleitung:** liest die neu gespeicherte Mischung und zeigt dieselben Werte.
- **Lautheit:** Ein Sinus mit 997 Hz auf einem Kanal ergibt −3,01 LUFS, so verlangt es die Norm. Mit einem Messgerät oder FL Studio wurde nicht verglichen.
- **Geprüft per Datei-Adresse:** Chrome ohne Oberfläche lädt die Seite ohne Fehler, auch mit reduzierter Bewegung und ohne WebGL. Klang und Messwerte liefen dort nicht mit.
- **Links:** Alle Quellen antworten.
- **Gemessen, nicht gehört:** Zusammengehörige Fassungen sind gleich laut. Mit Low-Cut verliert der Bereich von 85 bis 250 Hz knapp 3 dB. Der Kompressor verringert den Abstand der Silben von etwa 16 auf 5 dB. Ob die Vergleiche überzeugen und der Song gut klingt, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe und deutsche Bezeichnungen.
- **Nicht geprüft:** Edge, Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Stehen mehrere Figuren am selben Platz, weichen sie zur Seite aus. Dann zeigt der Regler das genaue Panorama, nicht die Bühne. Die Spitze ist ein einfacher Messwert, kein True Peak.
