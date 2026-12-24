# Das Pult kennenlernen

Station 1 des Kurses. Am Anfang stehen ein leeres Pult und ein leerer Club. Mit jedem Schritt fallen neue Teile auf das Pult, und wer sie ausprobiert, bekommt neue Gäste. Am Ende ist das Pult komplett, und elf Gäste tanzen.

- **Zielgruppe:** wer zum ersten Mal auflegt, egal mit welchem Programm
- **Art:** Tutorial zum Ausprobieren, dazu eine Liste zum Nachschlagen
- **Danach kannst du:** jedes Teil eines DJ-Pults benennen, bedienen und in deinem Programm wiederfinden

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der Ordner `DJ-Software` muss zusammenbleiben, weil alle Seiten `shared` benutzen. Stelle die Lautstärke zuerst niedrig ein.

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Rundgang | neun Schritte: Deck, Platte, Lautstärke, Klang, Filter, zweites Deck, Crossfader, Tempo und Sync, Tasten |
| Wegweiser | acht Schilder mit Stationsnummern stehen an den Teilen, um die es in den Stationen 2 bis 9 geht. Antippen erklärt den Zusammenhang und öffnet die Station |
| Hörtest | heraushören, welcher Regler verstellt ist |
| So heißt es bei dir | neun Teile und ihre Namen in sechs Programmen, dazu je eine Besonderheit |
| Übungen | fünf Aufgaben im eigenen Programm |

## Gut zu wissen

- **Jeder Schritt prüft sich selbst.** Ein Ziel zählt, sobald der Regler wirklich dort steht oder der Mix so klingt wie verlangt.
- **Das halb leere Pult ist Absicht.** Fehlende Teile sind gestrichelt, die Zahl darin nennt den Schritt, in dem sie kommen. Ein Hinweis neben der Aufgabe erklärt es, bis das Pult komplett ist.
- **Alles geht auch ohne 3D.** Neben der Aufgabe stehen dieselben Teile als Knöpfe und Schieber, für Tastatur, Touch und die flache Ansicht.
- **Jede Station führt hierher zurück.** „Zum Pult“ öffnet das fertige Pult mit dem Schild dieser Station, zum Beispiel `index.html#Tempo`. Der Rundgang merkt sich dabei, wo du warst.
- **Der Stand bleibt erhalten,** aber nur in deinem Browser. Die Nummern lassen sich jederzeit anklicken, auch um einen Schritt zu wiederholen.
- **Vorhören fehlt am Pult,** weil es einen zweiten Tonausgang braucht. In der Liste steht es trotzdem, denn in den Programmen ist es wichtig.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/tour-steps.js` | Texte, Teile und Ziele der neun Schritte |
| `scripts/step-controls.js` | die Teile eines Schritts als Knöpfe und Schieber |
| `scripts/ear-tasks.js` | die Aufgaben für den Hörtest |
| `scripts/signs.js` | die Schilder in 3D |
| `scripts/guide.js` | Nummern, Text und Link zum gewählten Schild |
| `scripts/app.js` | verbindet Bühne, Rundgang, Wegweiser, Hörtest und Liste |

Ablauf des Rundgangs, Pult, Klang und Gäste stehen in [`shared`](../README.md#gemeinsame-bausteine-in-shared). Ein weiterer Schritt braucht nur einen Eintrag in `tour-steps.js`.

Die Namen je Programm stehen in [`names/part-names.js`](../shared/scripts/names/part-names.js). Der [Spickzettel](../Spickzettel/) liest dieselbe Datei.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [tutorial](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/tutorial/SKILL.md) | kleine Schritte, nach jedem ein sichtbares Ergebnis |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Bewegung zeigt Neues und den Zustand des Mixes, mit ruhiger Fassung |

## Quellen

- VirtualDJ: [Basic Controls](https://virtualdj.com/manuals/virtualdj/interface/decks/deckbasics.html) und [Audio Mixer](https://virtualdj.com/manuals/virtualdj/interface/mixer/audio.html)
- djay Pro für Mac: [Oberfläche](https://help.algoriddim.com/user-manual/djay-pro-mac/getting-started/interface-overview) und [Mixer](https://help.algoriddim.com/user-manual/djay-pro-mac/mixing/mixing-basics/mixer)
- [rekordbox 7.3.0, Handbuch](https://cdn.rekordbox.com/files/20261125175011/rekordbox7.3.0_manual_EN.pdf)
- Serato DJ Pro: [Overview](https://support.serato.com/hc/en-us/articles/224859147), [Practice mode](https://support.serato.com/hc/en-us/articles/360001274635-Practice-mode), [Serato Play](https://support.serato.com/hc/en-us/articles/360001274856-Serato-Play) und [Virtual Deck](https://support.serato.com/hc/en-us/articles/224966387-Virtual-Deck)
- [Traktor Pro, Überblick](https://docs.native-instruments.com/online-guides/traktor-pro-manual/en/traktor-overview)
- [Mixxx 2.5, Oberfläche](https://manual.mixxx.org/2.5/en/chapters/user_interface.html)

„Noch nicht geprüft“ heißt: Die gelesenen Quellen sagen dazu nichts. Die Ratschläge zum Auflegen, etwa zu Bässen und Filterfahrten, sind gängige DJ-Praxis ohne Quelle.

## Prüfstand

**Geprüft am 23.12.2026 in Chrome:** Aufruf per `file://` ohne Server und ohne fremde Anfragen. Alle neun Schritte über die Knöpfe und Schieber, in 3D, mit reduzierter Bewegung und ohne 3D-Unterstützung. Am Pult selbst mit simulierter Maus jeder Schritt mit Ausnahme des sechsten, meist nur bis zum ersten Ziel. Teile, die noch fehlen, reagieren nicht. Der Hörtest bewertet Antworten und verrät am Pult nichts. Ansicht bei 1440, 1024, 820 und 375 Pixeln Breite.

**Wegweiser, geprüft am 24.12.2026 in Chrome:** alle acht Schilder in 3D mit simulierter Maus angeklickt, normal und mit reduzierter Bewegung, dazu die Nummern in der flachen Ansicht. Alle Links hin und zurück. Danach läuft der Rundgang an derselben Stelle weiter. Ansicht bei 1440 und 375 Pixeln Breite.

**Nicht geprüft:** wie es klingt und wie schwer der Hörtest ist, denn niemand hat ihn angehört. Firefox, Safari, echte Handys, langsame Rechner, Touch auf dem Pult, Screenreader. Kein Name und keine Übung wurde im jeweiligen Programm ausprobiert.
