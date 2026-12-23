# Stimme aufnehmen

Station 9 des Lernpfads. Das Gerät ist ein kleines Tonstudio: Ein aufziehbares Gebiss singt, das Mikrofon hört zu, eine Nadel schreibt den Pegel auf Papier. Abstand, Gain, Schaumstoff und Popschutz verändern die Aufnahme sofort hörbar und sichtbar.

- **Zielgruppe:** Einsteiger, die zum ersten Mal ihre Stimme aufnehmen
- **Art:** How-to mit Hörvergleichen, zwei Laboren und Fehlersuche
- **Stand:** 22.12.2026, abgestimmt auf FL Studio 2026.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Tonstudio | Abstand, Gain, Raum und Popschutz ausprobieren, sechs Beispiele, Urteil zu jeder Einstellung |
| Fang mit dem an, was du hast | drei Stufen der Ausrüstung, nötige Edition |
| Fünf Fehler, die du hören kannst | jeder Fehler neben derselben guten Aufnahme, dazu fünf Punkte vor dem Singen |
| Warum du dich zu spät hörst | Puffer, Bluetooth und Direct Monitoring als hörbares Echo |
| Und wie laut bist du? | Pegeltest mit dem eigenen Mikrofon |
| Einmal einrichten | acht Schritte zum Abhaken, getrennt für Mac und Windows |
| Aufnahme läuft | One-Click, Weg über den Mixer, mehrere Versuche, Mithören, Speicherort, Tasten |
| Wenn etwas nicht klappt | acht typische Probleme |
| Jetzt singst du | sechs Übungen |

## Gut zu wissen

- **Mono-Eingang:** Die Stimme gehört auf einen Eingang aus der unteren Mono-Liste, sonst kommt sie nur aus einer Seite.
- **Mehrere Versuche:** Blend recording muss aus sein, damit frühere Runden stumm bleiben. Edison ist als zweiter Weg beschrieben.
- **Audio logger:** Er behält die letzten Minuten des Masters.
- **Fehler, Pegel und Latenz** sind zum Anhören da, nicht nur zum Lesen.
- **Windows:** Mikrofonfreigabe, ASIO-Treiber und Puffer sind eigens beschrieben.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/phrase.js` | berechnet mit `shared/scripts/singer.js` die Phrase und ihre Bestandteile: Stimme, Bässe, Luftstöße, Hall |
| `scripts/booth.js` | mischt daraus eine Aufnahme und urteilt über sie |
| `scripts/level-strip.js` | Wellenform auf Papier, für 3D und flach |
| `scripts/flat-booth.js` | Raum und Mikrofon der flachen Ansicht, das Gebiss kommt aus `shared` |
| `scripts/latency-lab.js` | Labor zur Verzögerung |
| `scripts/mic-test.js` | Pegeltest mit dem eigenen Mikrofon |
| `scripts/checklist.js` | Listen zum Abhaken |
| `scripts/studio-parts.js`, `recording-studio.js` | Bauteile und Verhalten des 3D-Geräts |
| `scripts/app.js` | verbindet alles |

Ein weiteres Beispiel braucht nur einen Eintrag in `PRESETS` in `booth.js`.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Mund, Nadel und Papier folgen dem Ton, ruhige Variante |
| [motion-implementation](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-implementation/SKILL.md) | unterbrechbare Bewegung, Bildschleife nur bei Bedarf |

## Quellen

Am 22.12.2026 abgeglichen:

- [Audio Recording](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/recording_audio.htm): Eingänge, EXT, Mithören, Loop-Aufnahme, Edison, Fehlersuche
- [Recording with USB Microphones and Headsets](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/recording_audio_USBmic.htm): getrennte Geräte für Eingang und Ausgang
- [Audio Settings](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/envsettings_audio.htm): Treiber, Samplerate, Puffer, Underruns
- [Toolbar Panels](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/toolbar_panels.htm) und [Keyboard and Mouse Shortcuts](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/basics_shortcuts.htm): Tasten
- [Tools Menu](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/menu_tools.htm): Audio logger
- [FL Studio Editions Compared](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_editions.htm): Aufnahme ab Producer
- [Apple: Zugriff auf das Mikrofon](https://support.apple.com/de-de/guide/mac-help/mchla1b1e1fe/mac) und [Microsoft: App permissions for your microphone](https://support.microsoft.com/en-us/windows/turn-on-app-permissions-for-your-microphone-in-windows-94991183-f69d-b4cf-4679-c98ca45f577a): Freigaben

Mikrofonabstand, Zielbereich von −18 bis −6 dB und die Stufen der Latenz sind Faustregeln, keine Handbuch-Werte. Die 180 Millisekunden für Bluetooth sind ein grober Richtwert ohne Quelle.

## Prüfstand

- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 820 und 375 Pixel Breite, kein waagerechter Überlauf. Am Gerät Start, Schaumstoff-Taste, Gebiss und Gain ziehen, Drehen, Rück- und Unterseite. Leertaste, Beispiele in der flachen Ansicht, alle zehn Hörknöpfe, Latenz-Labor in allen Stufen. Lokale Links, Anker, Namen der Bedienelemente, doppelte IDs.
- **Geprüft per Datei-Adresse:** Start in Chrome ohne Oberfläche, auch mit reduzierter Bewegung und ohne WebGL.
- **Edge:** nicht bestätigt. Edge ohne Oberfläche lieferte an diesem Tag kein verwertbares Bild, auch nicht für die früher geprüfte Station 8.
- **Mikrofontest:** nur mit künstlichem Signal und verweigertem Zugriff geprüft, nicht mit einem echten Mikrofon.
- **Gemessen, nicht gehört:** Alle sechs Beispiele haben beim Abspielen dieselbe mittlere Lautstärke, „Gut“ erreicht −12 dB, „Übersteuert“ liegt über 0 dB. Ob die Stimme nach Stimme klingt und die Fehler echt wirken, muss ein Mensch beurteilen.
- **Nicht in FL Studio geprüft:** alle Abläufe und deutsche Bezeichnungen. Die 20 Minuten zum Einrichten sind geschätzt.
- **Nicht geprüft:** Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug, Flüssigkeit der Bewegung auf schwachen Geräten.
- **Bekannte Grenzen:** Die Akustik ist ein vereinfachtes Rechenmodell und etwas übertrieben. Das Latenz-Labor rechnet nur mit dem Puffer, die echte Verzögerung ist etwas größer.
