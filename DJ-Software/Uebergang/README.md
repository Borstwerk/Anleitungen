# Der erste Übergang

Station 4 des Kurses. Zwei Songs fahren als Züge nebeneinander, und deine Gäste steigen während der Fahrt um. Ein Wagen ist ein Teil des Songs, der Bass ist ein aufblasbarer Elefant. Davon trägt die Strecke nur einen.

- **Zielgruppe:** wer zwei Songs im gleichen Tempo laufen lassen kann und jetzt vom einen zum anderen will
- **Art:** Tutorial zum Ausprobieren, dazu eine Liste zum Nachschlagen
- **Danach kannst du:** den Anfang eines neuen Songteils hören, B im richtigen Moment starten, den Bass übergeben und A verschwinden lassen

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der Ordner `DJ-Software` muss zusammenbleiben, weil alle Seiten `shared` benutzen. Stelle die Lautstärke zuerst niedrig ein, in Schritt 4 dröhnt es mit Absicht.

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Rundgang | sieben Schritte: Wagen zählen, vorhören, B am Wagenanfang starten, zwei Bässe erleben, Bass tauschen, A ausblenden, alles am Stück |
| Dein Fahrtenschreiber | zeigt Lautstärke und Bass beider Songs, als Vorbild und von deiner letzten Fahrt mit fünf Prüfpunkten |
| So heißt es bei dir | acht Funktionen und ihre Namen in sechs Programmen, dazu je eine Besonderheit |
| Übungen | sechs Aufgaben im eigenen Programm |

## Gut zu wissen

- **Das Tempo ist schon gelöst.** Beide Songs laufen im Sync, der Takt stimmt immer. Offen ist nur, welcher Teil des Songs gerade läuft. Um das Tempo ging es in [Station 3](../Tempo/).
- **„Vormachen lassen“ zeigt den ganzen Übergang.** Das zählt nicht als eigene Fahrt.
- **Einen echten Kopfhörerausgang gibt es hier nicht.** Die Taste macht den Raum leiser und B hörbar, damit du die Idee verstehst.
- **„Bass tauschen“ dreht zwei Knöpfe auf einmal.** Am echten Pult machst du das mit beiden Händen.
- **Die Grenzen sind für diese Seite festgelegt.** Der Basstausch darf bis zu einen Takt neben dem Wagenanfang liegen, zwei Bässe dürfen höchstens zwei Schläge lang zusammen laufen.
- **Alles geht auch ohne 3D.** Dann siehst du beide Züge von der Seite.
- **Der Stand bleibt erhalten,** aber nur in deinem Browser. Jeder Schritt lässt sich über seine Nummer wiederholen.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/trip.js` | die Fahrt: zwei Songs, Wagen, Lautstärke, Bass und Vorhören |
| `scripts/trip-recorder.js` | zeichnet einen Übergang auf und prüft ihn |
| `scripts/demo-drive.js` | Fahrplan des Vorbilds, der Autopilot fährt ihn vor |
| `scripts/crowd.js` | wer auf welchem Zug tanzt |
| `scripts/tour-steps.js` | Texte, Startstellung und Ziele der sieben Schritte |
| `scripts/train-parts.js`, `railway.js` | Bauteile und Bewegung der Bahn in 3D |
| `scripts/train-board.js` | die flache Ansicht |
| `scripts/step-controls.js` | dieselbe Bedienung als Knöpfe und Schieber |
| `scripts/trip-chart.js`, `trip-log.js` | Schaubild und Bericht der Fahrt |
| `scripts/app.js` | verbindet alles |

Songs, Decks, Mischpult, Gäste und Rundgang kommen aus [`shared`](../README.md#gemeinsame-bausteine-in-shared).

Die Namen je Programm stehen in [`names/transition-names.js`](../shared/scripts/names/transition-names.js). Der [Spickzettel](../Spickzettel/) liest dieselbe Datei.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [tutorial](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/tutorial/SKILL.md) | jeder Handgriff einzeln, am Ende alles am Stück mit Rückmeldung |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | die Bewegung ist die Erklärung: Züge heben sich mit der Lautstärke, Elefanten verlieren Luft, mit ruhiger Fassung |

## Quellen

- VirtualDJ: [Mixer](https://virtualdj.com/manuals/virtualdj/interface/mixer/audio.html), [Master](https://virtualdj.com/manuals/virtualdj/interface/mixer/master.html), [Automix](https://virtualdj.com/manuals/virtualdj/interface/browser/sideview/automix.html), [Optionen](https://virtualdj.com/manuals/virtualdj/appendix/optionslist.html)
- djay Pro für Mac: [Settings, Mixer](https://help.algoriddim.com/user-manual/djay-pro-mac/settings/mixer), [Pre-cueing](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/mixing-basics/pre-cueing), [Phrase Sync](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/song-sections/phrase-sync), [Phrase Meter](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/song-sections/phrase-meter), [Automix](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/automix)
- [rekordbox 7.3.0, Handbuch](https://cdn.rekordbox.com/files/20261125175011/rekordbox7.3.0_manual_EN.pdf), unter anderem Seite 147 und 175 zum Vorhören, Seite 173 zu Automix
- Serato DJ Pro: [Mixer](https://support.serato.com/hc/en-us/articles/223446728-Mixer), [Autoplay](https://support.serato.com/hc/en-us/articles/224969667-Autoplay), [Auto mix](https://support.serato.com/hc/en-us/articles/202304934-Can-Serato-DJ-auto-mix-my-songs). Diese Seiten lehnen automatische Abrufe ab und wurden nur als Auszug aus der Suche gesehen.
- Traktor Pro: [Basic Usage Tutorials](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/basic-usage-tutorials), dort „EQing the Bass Frequencies of Tracks during Transition“, [Overview](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/traktor-overview), [Preferences](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/preferences)
- Mixxx 2.5: [User Interface](https://manual.mixxx.org/2.5/en/chapters/user_interface.html), [Djing with Mixxx](https://manual.mixxx.org/2.5/en/chapters/djing_with_mixxx.html), [Preferences, Mixer](https://manual.mixxx.org/2.5/en/chapters/preferences/mixer.html)

„Noch nicht geprüft“ heißt: Die gelesenen Quellen sagen dazu nichts. Den Bass von B vor dem Übergang herauszunehmen und dann zu tauschen, beschreibt das Handbuch von Traktor. Acht Takte je Teil sind gängige DJ-Praxis ohne Quelle.

## Prüfstand

**Geprüft am 23.12.2026 in Chrome:** Aufruf per `file://` ohne Server und ohne fremde Anfragen. Alle sieben Schritte über Knöpfe und Schieber, in 3D, mit reduzierter Bewegung und ohne 3D-Unterstützung. An der Bahn selbst mit simulierter Maus alle fünf Tasten, beide Lautstärke-Schieber und der Bassknopf von B, der von A nicht. Falsch gezählt, B zu früh gestartet, Bass mitten im Wagen getauscht, eine misslungene und eine saubere Fahrt im Fahrtenschreiber, die Vorführung bis zum Ende. Ansicht bei 1440, 1024, 820 und 375 Pixeln Breite.

**Nicht geprüft:** wie der Übergang klingt, denn niemand hat ihn angehört. Firefox, Safari, echte Handys, Touch an der Bahn, Screenreader. Kein Name und keine Übung wurde im jeweiligen Programm ausprobiert.
