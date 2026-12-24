# Effekte: Spiegelkabinett

Ein Song steht vor einem Zerrspiegel. Im Glas siehst du, was aus dem Lautsprecher kommt: Beim Echo wird aus einer Figur eine ganze Reihe, beim Crusher wird sie eckig, und beim Filter fehlt der Kopf.

- **Zielgruppe:** wer zwei Songs mischen kann und jetzt Effekte ausprobieren will, egal mit welchem Programm
- **Art:** Tutorial zum Ausprobieren, dazu eine Liste mit den Namen der Effekte
- **Stand:** Station 6 des Kurses, 23.12.2026

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der Ordner `DJ-Software` muss zusammenbleiben, weil alle Seiten `shared` benutzen. Stelle die Lautstärke zuerst niedrig ein.

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Rundgang | sieben Schritte: Echo-Ausstieg, Länge im Takt, Hall bis zur Eins, Filter, vier Klangfarben, Roll, Bremse und Rückspulen. Danach freies Spiel |
| Und jetzt ohne hinzusehen | Hörtest mit sechs Effekten, der Spiegel bleibt dabei leer |
| Vier Wege hinaus | vier Übergänge zum Vorspielen, dazu ein Fahrplan mit Lautstärke, Bass und Effekt |
| So heißt es bei dir | neun Effekte in sechs Programmen und die Frage, ob ein Echo bei geschlossenem Regler weiterklingt |
| Übungen | sechs Aufgaben für das eigene Programm |

## Gut zu wissen

- **Das Spiegelbild** wird aus den Reglern und Effekten berechnet, nicht aus dem Klang. Größe steht für Lautstärke. Das Echo zeigt höchstens vier Wiederholungen, zu hören sind mehr.
- **Gate** ist als Streifen gezeichnet und blinkt nicht, damit niemand auf ein schnelles Flackern schauen muss.
- **Die Effekte** liegen hier hinter dem Lautstärkeregler. In den Programmen ist das unterschiedlich und oft einstellbar.
- **Beide Songs** kreisen im Höhepunkt, damit immer etwas zu hören ist. Läuft B neben A, bekommt B seinen Bass erst, wenn A leise ist. Bei den Übergängen gilt beides nicht.
- **Roll** landet auf dieser Seite immer an der richtigen Stelle, denn der Song läuft im Hintergrund weiter. Der Schritt prüft nur, ob du die Eins triffst, auf einen Dreiviertelschlag genau.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/fx-session.js` | die zwei Songs, die Effekte auf A und was der Rundgang davon wissen muss |
| `scripts/reflection.js` | rechnet Regler und Effekte in das Spiegelbild um, für beide Ansichten |
| `scripts/distortion.js` | verbiegt eine 3D-Figur auf der Grafikkarte |
| `scripts/mirror-parts.js`, `mirror-hall.js` | Bauteile und Verhalten des Spiegelkabinetts in 3D |
| `scripts/flat-mirror.js` | flache Ansicht |
| `scripts/tour-steps.js` | Texte und Ziele der sieben Schritte |
| `scripts/step-controls.js` | Knöpfe und Schieber neben dem Text |
| `scripts/autopilot.js` | die vier Übergänge als Reglerkurven |
| `scripts/transition-panel.js` | Auswahl, Vorspiel und Fahrplan |
| `scripts/fx-remarks.js` | Besonderheiten der Programme und Aufgaben für den Hörtest |
| `scripts/app.js` | verbindet alles |

Klang, Songs, Hörtest und Effektnamen liegen in [`shared`](../README.md#gemeinsame-bausteine-in-shared). Ein weiterer Übergang braucht nur einen Eintrag in `autopilot.js`.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | jede Verzerrung zeigt einen Effekt, reduzierte Bewegung startet flach |

## Quellen

Gelesen:

- VirtualDJ: [Effekte](https://virtualdj.com/manuals/virtualdj/interface/decks/decksadvanced/effects.html), [Pads](https://virtualdj.com/manuals/virtualdj/interface/decks/decksadvanced/pads.html), [Optionen](https://virtualdj.com/manuals/virtualdj/appendix/optionslist.html) mit `fxProcessing`
- djay Pro für Mac: [Effects section](https://help.algoriddim.com/user-manual/djay-pro-mac/performance-tools/effects/effects-section), [Filter FX](https://help.algoriddim.com/user-manual/djay-pro-mac/performance-tools/effects/filter-fx), [Mixer settings](https://help.algoriddim.com/user-manual/djay-pro-mac/settings/mixer) mit FX routing
- rekordbox: [Handbuch 7.3.0](https://cdn.rekordbox.com/files/20261125175011/rekordbox7.3.0_manual_EN.pdf), Kapitel „Using effect features“
- Serato: [Liste der DJ-FX](https://support.serato.com/hc/en-us/articles/10271055029263-DJ-FX-Channel-FX-list)
- Traktor Pro: [Effect Reference](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/effect-reference) und [Overview](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/traktor-overview)
- [Mixxx 2.5, Effects](https://manual.mixxx.org/2.5/en/chapters/effects.html), dazu die Effektnamen aus dem Quelltext von Mixxx 2.5

Nur als Auszug aus der Suche gesehen, nicht im Ganzen gelesen:

- [VirtualDJ 8, User Guide](https://virtualdj.com/documents/Manuals/VirtualDJ8_User_Guide.pdf)
- [djay Pro 2, älteres Handbuch](https://download.algoriddim.com/manual/djay-pro-mac-manual-loqual.pdf)
- [rekordbox 5.5, Handbuch](https://cdn.rekordbox.com/files/20200214194946/rekordbox5.5.0_manual_EN.pdf) und [Belegung des DJM-S7](https://cdn.rekordbox.com/files/20210119160906/DJM-S7_Hardware_Diagram_en.pdf)
- [Serato, Post-Fader DJ-FX with Rane Mixers](https://support.serato.com/hc/en-us/articles/202538090-Post-Fader-DJ-FX-with-Rane-Mixers), ein Artikel zu älteren Geräten

Einige Namen für VirtualDJ, djay Pro und rekordbox stammen aus diesen Auszügen und teils aus älteren Fassungen. Die Seite mit den Effekten von VirtualDJ ist beim Hersteller zurzeit leer. Traktor nennt als Voreinstellung nur „insert effects“. Dass ein Echo dabei mit dem Regler verschwindet, stammt aus einem Auszug eines [Artikels bei Bonedo](https://www.bonedo.de/artikel/einrichtung-der-effekt-units-und-mixer-effekte-in-native-instruments-traktor-pro). Die Tipps zum Einsatz der Effekte sind gängige DJ-Praxis ohne Quelle.

## Prüfstand

**Geprüft am 23.12.2026 in Chrome:** Aufruf per `file://` ohne Server und ohne fremde Anfragen. Schritte 1 bis 4 in 3D, mit reduzierter Bewegung und ohne 3D-Unterstützung, Schritte 5 bis 7 mit reduzierter Bewegung, ohne 3D-Unterstützung und in 3D. Dabei auch falsche Wege: Echo zu früh aus, Hall neben der Eins aus, Song B zu spät. Am Bedienfeld in 3D mit simulierter Maus alle Tasten und die drei Drehknöpfe. Nach dem Echo-Ausstieg klingt das Echo messbar allein weiter. Alle vier Übergänge ganz durchgelaufen, ohne Übersteuern. Hörtest und Vorspiel lösen sich gegenseitig ab, und beim Raten verrät die Bühne nichts. Ansicht bei 1440, 1024, 820 und 375 Pixeln Breite in 3D, die flache bei 1440.

**Nicht geprüft:** wie es klingt und wie schwer der Hörtest ist, denn niemand hat es angehört. Firefox, Safari, echte Handys, langsame Rechner, Touch auf dem Bedienfeld, Screenreader. Kein Name, keine Einstellung und keine Übung wurde im jeweiligen Programm ausprobiert.

