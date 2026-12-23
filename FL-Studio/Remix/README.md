# Einen Remix machen

Station 14 des Lernpfads. Tonart heißt auf Englisch *key*, also ist der Remix ein Tresor. Die sechs Bolzen am Rad sind die Töne des Gesangs, der Ring zeigt, welche Töne die Akkorde erlauben. Rastet alles ein, geht die Tür auf, und das Gebiss singt. Ein Riemen zwischen Tempo und Rad zeigt den Unterschied zwischen Resample und Stretch: Mit Riemen dreht das Tempo die Tonhöhe mit.

- **Zielgruppe:** wer schon Beats und Akkorde baut und einen vorhandenen Gesang neu einkleiden will
- **Art:** Tutorial zum Ausprobieren, Begleiter beim ersten eigenen Remix
- **Stand:** 23.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Tresor | Tempo, Tonhöhe, Riemen, Akkorde und Beat ändern und hören, ob der Gesang passt |
| Drei Tresore zum Knacken | drei Aufträge mit Auflösung: Stretch, Resample als Tonhöhentrick, Tonhöhe |
| Material | woher Gesang und Spuren kommen |
| Die Tonart finden | gehörte Töne im Ring anklicken, bis nur noch wenige Tonarten übrig sind |
| So wird er deiner | sechs Handgriffe mit Vorher und Nachher |
| So geht es in FL Studio | Trennen, Tempo binden, Tonhöhe ändern, Modi und Editionen |
| Dein erster Remix | acht Schritte zum Abhaken |
| Knacken ja, ausräumen nein | Rechte in Kurzform |

## Gut zu wissen

- **Tonart:** FL Studio kann die Tonleiter aus Noten erkennen, mit **Scale highlighting › Automatic**.
- **Strecken:** Gestreckter Gesang klingt wirklich gestreckt. Die Seite rechnet ihn um und lässt die Tonhöhe stehen.
- **Tonhöhe** lässt sich in Halbtönen ändern, unabhängig vom Tempo.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/remix-rules.js` | Töne, Akkordfolgen und die Frage, welcher Ton passt |
| `scripts/time-stretch.js` | ändert die Länge eines Klangs ohne die Tonhöhe |
| `scripts/vocal.js` | der Gesang, angepasst an Tempo und Tonhöhe |
| `scripts/band.js` | Beats und Instrumente |
| `scripts/remix-player.js` | spielt Band und Gesang im Takt |
| `scripts/examples.js` | berechnet die Hörvergleiche |
| `scripts/remix-store.js` | Speichern und Laden, prüft den Inhalt |
| `scripts/jobs.js`, `key-finder.js`, `note-ring.js` | Aufträge, Tonartsuche, Ring der zwölf Töne samt flacher Ansicht |
| `scripts/safe-parts.js`, `safe.js` | Bauteile und Verhalten des Tresors in 3D |
| `scripts/app.js` | verbindet alles |

Eine weitere Akkordfolge braucht einen Eintrag in `chordSets` in `remix-rules.js`, ein weiterer Auftrag einen in `jobs.js`.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Riemen, Bolzen und Tür zeigen Ursache und Wirkung, ruhige Variante ohne Bewegung |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

Mit dem [Handbuch von FL Studio](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/) abgeglichen:

- [Stem Separation und Remix a song](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist_stemseparation.htm)
- [Sampler-Kanal mit Time stretching](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/chansettings_sampler.htm)
- [Audio Clips](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist_audioclip.htm)
- [Menü der Piano Roll mit Scale highlighting](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/pianoroll_menu.htm)
- [NewTone](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Newtone.htm), [Slicex](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Slicex.htm) und [Fruity Filter](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Filter.htm)
- [Editionen und Testversion](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_feature.htm)

Die Grenze von 15 Prozent beim Strecken, die Tempi der Stile und die Tipps zum Arrangieren sind Erfahrungswerte ohne Quelle. Der Abschnitt über Rechte ist eine Orientierung ohne Quelle und keine Rechtsberatung.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 1024, 820 und 375 Pixel Breite, bei 375 ohne waagerechten Überlauf. Rad, Tempo-Scheibe, Riemen, Ring, Tür und Startknopf ausgelöst, Rückseite, flache Ansicht, Leertaste. Alle drei Aufträge gelöst, beim Plattentrick zählt nur 119 BPM. Tonartsuche mit passenden und falschen Tönen, Häkchen, Speichern und Laden, unbrauchbarer Speicherinhalt, doppelte IDs.
- **Strecken:** In sieben Kombinationen aus Tempo und Tonhöhe stimmt die Länge, und zwei gemessene Töne weichen höchstens 0,2 Halbtöne vom Soll ab, meist gar nicht.
- **Pegel:** Alle vier Beats mit allen fünf Akkordfolgen liegen vor dem Limiter bei höchstens −2,0 dB, gemessen über zwei Takte. Die geprüften Hörvergleiche bleiben am Ausgang unter −6 dB.
- **Bisherige Anleitung:** übernimmt Einstellungen und Häkchen und lässt die neuen Felder stehen.
- **Geprüft per Datei-Adresse:** Chrome ohne Oberfläche lädt die Seite und spielt Remix und einen Hörvergleich, auch mit reduzierter Bewegung und ohne WebGL.
- **Links:** Alle Quellen antworten.
- **Gemessen, nicht gehört:** Ob Stimme, Beats und Hörvergleiche gut klingen, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe und Menünamen.
- **Nicht geprüft:** Edge, Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Der Gesang ist berechnet und hat keinen Text. Die sechs gesungenen Töne passen in mehrere Tonarten, deshalb kann der Tresor auch bei anderen Akkorden aufgehen als denen des Originals.
