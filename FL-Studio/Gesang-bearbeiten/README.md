# Gesang bearbeiten

Station 10 des Lernpfads. Das Gerät ist eine Waschanlage: Das Gebiss aus Station 9 kommt schmutzig an und fährt durch sechs Effekte. An jeder Haltestelle ist genau ein Effekt mehr zu hören.

- **Zielgruppe:** Einsteiger mit einer eigenen Aufnahme, die nach Song klingen soll
- **Art:** How-to mit Hörvergleichen, einer Übung zum Comping und einem Labor
- **Stand:** 22.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Waschanlage | Roh, Hochpass, EQ, De-Esser, Kompressor, Hall, Delay nacheinander, gleich laut, auf Wunsch mit Beat |
| Erst schneiden, dann waschen | acht Schritte und warum die Reihenfolge zählt |
| Bau dir den perfekten Take | aus drei Takes die vier sauberen Stücke heraushören |
| Sechs Handgriffe vor den Effekten | Rauschen, Atmer, Schnitte, Timing, Tonhöhe und Doubles im Vergleich |
| Dreh selbst an der Kette | alle Regler, drei Voreinstellungen, Anzeige der Kompression, eigene Aufnahme |
| So geht es in FL Studio | acht Aufgaben für Mac und Windows, Frequenztabelle, nötige Editionen |
| Jetzt deine Stimme | acht Schritte zum Abhaken |

## Gut zu wissen

- **Zusammenfügen:** Der neue Clip enthält die Effekte der Mixerspur und läuft auf den Master. Die Seite erklärt, was daraus folgt.
- **Handgriffe:** Alle Fehler sind hörbar, auch der Knackser an einem harten Schnitt.
- **Lautstärke:** Vergleiche laufen gleich laut. Im Labor meldet eine Zeile, wenn die Kette lauter oder leiser ist als die rohe Stimme.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/takes.js` | berechnet die Gesangszeile, ihre Fehler und den Beat, schneidet und mischt |
| `scripts/vocal-chain.js` | die sechs Effekte, live und im Voraus berechnet |
| `scripts/presets.js` | Voreinstellungen Pop, Rap und Ballade |
| `scripts/wash-steps.js` | Namen, Farben und Texte der Haltestellen |
| `scripts/wash-cycle.js` | rechnet jede Haltestelle durch und misst Mund, Wellenform und Kompression |
| `scripts/wash-parts.js`, `washing-line.js` | Bauteile und Verhalten des 3D-Geräts |
| `scripts/flat-line.js` | flache Ansicht |
| `scripts/comping.js` | Übung mit drei Takes |
| `scripts/treatments.js` | Klänge der Hörvergleiche |
| `scripts/chain-lab.js` | Labor mit allen Reglern |
| `scripts/app.js` | verbindet alles |

Eine weitere Voreinstellung braucht nur einen Eintrag in `presets.js`.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Schere, Presse und Mund folgen dem Ton, ruhige Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

Am 22.12.2026 abgeglichen, alle aus dem [Handbuch von FL Studio](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/):

- [Audio Clips](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist_audioclip.htm)
- [The Playlist](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/playlist.htm)
- [Keyboard & Mouse Shortcuts](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_shortcuts.htm)
- [Noise Removal Tool](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/editortool_clean.htm)
- [NewTime](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Newtime.htm)
- [NewTone](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Newtone.htm)
- [Pitcher](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Pitcher.htm)
- [Fruity Parametric EQ 2](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Parametric%20EQ%202.htm)
- [Maximus Tutorials](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Maximus_Tutorials.htm)
- [Fruity Limiter](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Limiter.htm)
- [Mixer Explained](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/mixer.htm)
- [Fruity Reeverb 2](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Reeverb%202.htm)
- [Fruity Delay 3](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Fruity%20Delay%203.htm)
- [FL Studio Editions Compared](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_editions.htm)

Frequenzbereiche, 3 bis 6 dB Kompression, Ratio 3 bis 4 und alle Voreinstellungen sind Faustregeln, keine Handbuch-Werte.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 820 und 375 Pixel Breite, kein waagerechter Überlauf. Am Gerät Start, Stationstaste, Gebiss ziehen, Drehen, Rückseite. Leertaste, flache Ansicht, Comp wählen, abspielen und auflösen, alle Takes und Vergleichsklänge starten, Labor mit Anzeigen, Umschalter Mac und Windows. Lokale Links, Anker, Namen der Bedienelemente, doppelte IDs.
- **Eigene Aufnahme:** mit einer künstlichen WAV-Datei und einer unlesbaren Datei geprüft, nicht mit echtem Gesang.
- **Geprüft per Datei-Adresse:** Chrome ohne Oberfläche, auch mit reduzierter Bewegung und ohne WebGL. In allen drei Fällen wurde der Klang berechnet und abgespielt.
- **Gemessen, nicht gehört:** Der De-Esser senkt die Spitzen der S-Laute um rund 9 dB, der Kompressor halbiert etwa den Abstand zwischen lauten und leisen Silben. Der harte Schnitt ist in den Höhen mindestens 20 dB lauter als der Schnitt mit Blende. Die drei Voreinstellungen sind höchstens 1 dB lauter als die rohe Stimme. Ob das alles nach Gesang klingt und die Fehler gut herauszuhören sind, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe und deutsche Bezeichnungen.
- **Nicht geprüft:** Edge, Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Die Effekte sind im Browser nachgebaut und klingen nicht genau wie die Plugins. Auf Laptop-Lautsprechern ist der Hochpass kaum zu hören, weil sie das Brummen gar nicht wiedergeben.
