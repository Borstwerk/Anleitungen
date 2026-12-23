# Mashups und Übergänge

Station 15 des Lernpfads. Zwei Songs sind zwei Gebisse am Trapez. Sie schwingen im Takt und treffen sich auf jeder Eins in der Mitte. Die Weite des Schwungs ist die Lautstärke, die Eisenkugel ist der Bass. Beim Bass-Swap fliegt sie auf der Phrasengrenze von einem zum anderen. Liegt Song B zwei Schläge daneben, verfehlen sie sich, und die Kugel fällt.

- **Zielgruppe:** wer schon einen Remix gebaut hat und zwei Songs verbinden will
- **Art:** Tutorial zum Ausprobieren, Begleiter beim ersten eigenen Mashup
- **Stand:** 23.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Trapez | acht Übergänge hören und sehen, dazu falsche Tonart und falscher Einsatz |
| Acht Nummern im Programm | Reglerkurven über 16 Takte, wann welcher Übergang passt und die Schritte in FL Studio |
| Übereinander oder nacheinander | A über B, Medley, Schichten |
| Passen die beiden zusammen | Rechner für Tempo und Tonart mit Rad der 24 Tonarten, Grundakkorde zum Hören |
| Die Eins treffen | Übung: im richtigen Moment wechseln, mit und ohne Zählhilfe |
| So geht es in FL Studio | Vorbereitung, Phrasen, Automation-Clips, Tonart |
| Dein erstes Mashup | acht Schritte zum Abhaken |
| Ohne Netz? Lieber nicht | Rechte in Kurzform |

## Gut zu wissen

- **Exakte Tempowerte** im Automation-Clip gehen laut Handbuch über **Copy value** und **Paste value**, nicht durch Eintippen am Punkt.
- **Echo-Out** nutzt den Regler **Wet** unter Input in Fruity Delay 3. Eine eigene Send-Spur ist nicht nötig.
- **Editionen:** Automation-Clips gibt es in jeder Edition. Fruity begrenzt nur die Zahl der Audio-Clips auf acht.
- **Notennamen** wie in FL Studio und Station 14: B ist das deutsche H.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/songs.js` | Noten, Rhythmen und Mundbewegung der zwei Songs |
| `scripts/acts.js` | die acht Übergänge: Kurven, Texte, Schritte |
| `scripts/voices.js` | berechnet beide Stimmen und spielt einzelne Töne |
| `scripts/decks.js` | zwei Kanäle mit Bass-Regler, Hochpass, Lautstärke und Echo |
| `scripts/act-player.js` | spielt eine Nummer Schritt für Schritt |
| `scripts/pose.js` | übersetzt eine Stelle in Haltungen, für 3D und flach |
| `scripts/curves.js` | zeichnet die Reglerkurven |
| `scripts/pair-rules.js`, `pair-check.js` | Rechner: Regeln und Bedienung |
| `scripts/phrase-game.js` | Übung „Die Eins treffen“ |
| `scripts/mash-store.js` | Speichern und Laden, prüft den Inhalt |
| `scripts/flat-trapeze.js` | flache Ansicht |
| `scripts/trapeze-parts.js`, `trapeze.js` | Bauteile und Verhalten des Trapezes in 3D |
| `scripts/app.js` | verbindet alles |

Ein weiterer Übergang braucht nur einen Eintrag in `acts.js`. Klang, Trapez und Zeichnung folgen derselben Kurve.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Schwung, Kugel und Echo zeigen, was die Regler tun, ruhige Variante ohne Bewegung |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

Mit dem [Handbuch von FL Studio](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/) abgeglichen:

- [Automation Clips](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist_automationclip.htm)
- [Werkzeugleiste, Tempo automatisieren](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/toolbar_panels.htm)
- [Playlist](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist.htm) und [Audio Clips](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist_audioclip.htm)
- [Sampler-Kanal mit Time stretching](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/chansettings_sampler.htm)
- [Mixer-Track-Eigenschaften](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/mixer_trackprops.htm)
- [Fruity Filter](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Filter.htm), [Fruity Delay 3](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Delay%203.htm) und [Gross Beat](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Gross%20Beat.htm)
- [Editionen und Testversion](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_feature.htm) und [Editionen im Vergleich](https://www.image-line.com/fl-studio/compare-editions/)

Die Handbuchseite über Editionen nennt Automation-Clips erst bei Producer, die Seite über Automation-Clips und die Vergleichstabelle nennen sie für alle. Die Anleitung folgt den beiden letzten.

Tonartregeln und Kennungen wie 8A sind gängige Musiktheorie und DJ-Praxis ohne Quelle. Auch die Grenzen von 6 und 12 Prozent beim Tempo und zwei Halbtönen bei der Tonhöhe sind Faustregeln. Der Abschnitt über Rechte ist eine Orientierung ohne Quelle und keine Rechtsberatung.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 1024, 820 und 375 Pixel Breite, ohne waagerechten Überlauf. Startknopf, Tafel, Song B und Lampen in 3D angeklickt, Rückseite und Unterseite, flache Ansicht, Leertaste. Haltungen bei Crossfade, Bass-Swap, Filter-Sweep und Echo-Out, dazu falsche Tonart und falscher Einsatz.
- **Zählübung:** ein Treffer auf der Phrasengrenze und ein zu früher Druck, danach endet Song B von selbst.
- **Rechner:** alle 24 Grundtöne stimmen mit einer früheren, getrennt geschriebenen Fassung überein. Fünf Tempopaare mit halbem und doppeltem Tempo, ungültige Eingaben.
- **Pegel:** Alle acht Übergänge liegen vor dem Limiter bei höchstens −3,2 dB, gemessen über die acht Takte des Übergangs, den Crossfade über alle 16.
- **Bisherige Anleitung:** Übergang, Tonart, Songpaar und Häkchen in beide Richtungen übernommen. Unbrauchbarer Speicherinhalt, doppelte IDs.
- **Geprüft per Datei-Adresse:** Chrome ohne Oberfläche lädt die Seite und spielt, auch mit reduzierter Bewegung und ohne WebGL.
- **Links:** Alle Quellen und alle Seiten im Lernpfad antworten.
- **Gemessen, nicht gehört:** Ob die beiden Songs und die Übergänge gut klingen, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe und Menünamen.
- **Nicht geprüft:** Edge, Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Der Rechner vergleicht Tonleitern, keine Melodien. Beim Loop-Roll wiederholt die Seite die Noten, FL Studio würde die Aufnahme zerschneiden.
