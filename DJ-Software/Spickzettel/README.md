# Spickzettel

Seite zum Nachschlagen. Videos und Handbücher benutzen für dasselbe oft verschiedene Wörter. Du gibst ein Wort ein, und eine Fallblatttafel klappt um: sechs Zeilen, sechs Programme, sechs Namen.

- **Zielgruppe:** alle, die ein Video zu einem fremden Programm schauen oder am Pult schnell etwas suchen
- **Art:** Nachschlagewerk
- **Stand:** 24.12.2026. Die Versionen der Programme stehen unter „Quellen“.

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der Ordner `DJ-Software` muss zusammenbleiben, weil alle Seiten `shared` benutzen.

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Tafel und Suche | ein Wort aus irgendeinem der sechs Programme eingeben und die Entsprechungen sehen. Ein Tipp auf eine Zeile wählt dein Programm |
| Das ganze Wörterbuch | 64 Einträge in neun Themen für dein Programm, auf Wunsch mit einem zweiten daneben |
| Ohne Controller | zwölf Handgriffe mit der Tastatur, für Mac oder Windows |
| Das Wichtigste für den Abend | Zählen, Übergang, Songwahl und Aufnehmen in Stichworten |

„Drucken“ bringt Wörterbuch, Tasten und Regeln für das gewählte Programm auf drei Seiten A4.

## Gut zu wissen

- **„Noch nicht geprüft“ und „nicht gefunden“** heißen: Die gelesenen Quellen sagen dazu nichts. Die Funktion kann es trotzdem geben.
- **Klartext statt Kurswörter:** Die Stationen reden von Fahnen, Geist und Magnet. Hier steht der übliche Begriff, und darunter, wie die Station es nennt.
- **Was mehrere Stationen erklären,** steht nur einmal da, zum Beispiel „Sync“ unter „Tempo und Sync“.
- **Tasten:** Die Listen der Hersteller gelten für englische Tastaturen und die Belegung ab Werk.
- **Faustregeln** stammen aus den Stationen und sind keine Vorschriften.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/terms.js` | führt die Namenslisten zusammen und gibt ihnen verständliche Überschriften |
| `scripts/term-search.js` | Suche über Überschriften, Namen, Erklärungen und Themen |
| `scripts/shortcuts.js` | Tasten je Programm |
| `scripts/key-table.js` | Tabelle der Tasten für Mac oder Windows |
| `scripts/term-list.js` | das Wörterbuch als Liste, mit Themen und Vergleich |
| `scripts/flap-print.js` | bedruckt die Blätter der Tafel |
| `scripts/flap-row.js` | eine Zeile der Tafel, die umklappt |
| `scripts/board-parts.js`, `board.js` | Bauteile und Verhalten der Tafel in 3D |
| `scripts/flat-board.js` | die Tafel als HTML |
| `scripts/flap-sound.js` | das Klappern |
| `scripts/app.js` | verbindet alles |

Die Namen selbst stehen in [`shared/scripts/names`](../shared/scripts/names/) und in [`effect-list.js`](../shared/scripts/effect-list.js). Ein neuer Eintrag dort erscheint in der Station und hier. Nur wenn sein Name ohne die Station unverständlich ist, braucht er in `terms.js` einen Klartext.

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [reference-docs](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/reference-docs/SKILL.md) | eine Quelle für jeden Namen, gleicher Aufbau je Eintrag, Lücken sichtbar lassen |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Blätter fallen Zeile für Zeile, mit ruhiger Fassung ohne Klappen |

## Quellen

Zu den Namen: siehe README der jeweiligen Station. Zu den Tasten:

- VirtualDJ: [VirtualDJ Default](https://virtualdj.com/manuals/hardware/keyboard/default.html)
- djay Pro 6 für Mac: [Keyboard & Mouse settings](https://help.algoriddim.com/user-manual/djay-pro-mac/settings/keyboard-mouse). Die Beschriftung zu „Loop halb, doppelt“ ist dort nicht eindeutig, die Reihenfolge der zwei Tasten kann vertauscht sein.
- [rekordbox 7.0.5, Default Keyboard Shortcut Reference](https://cdn.rekordbox.com/files/20241203185020/rekordbox7.0.5_default_keyboard_shortcut_reference_EN.pdf), Belegung „Performance 1“. Die Tasten zum Laden sind dort nur als Bild zu sehen und fehlen deshalb.
- Serato: [Serato DJ Keyboard Shortcuts](https://the-drop.serato.com/how-to/serato-dj-keyboard-shortcuts/), Blog des Herstellers, Juli 2020. [Keyboard Shortcuts](https://support.serato.com/hc/en-us/articles/233087008-Keyboard-Shortcuts) nur als Auszug aus der Suche gesehen.
- Traktor Pro: [Handbuch zu Pro 2.9](https://www.native-instruments.com/fileadmin/ni_media/downloads/manuals/TRAKTOR_PRO_2_9_Manual_Englisch_2015_08.pdf), nur als Auszug aus der Suche gesehen
- Mixxx 2.6: [Keyboard mapping table](https://manual.mixxx.org/2.6/en/chapters/appendix/keyboard_mapping_table)

## Prüfstand

**Geprüft am 24.12.2026 in Chrome:** Aufruf per `file://` ohne Server und ohne fremde Anfragen.

- **Suche:** Jede Überschrift, jedes Kurswort und jeder Name aus allen Programmen eingegeben, 458 Eingaben. Der passende Eintrag steht immer unter den ersten sechs.
- **Tafel:** 64 Einträge durchgeblättert, jede Zeile mit den Daten verglichen. Tasten und Zeilen in 3D mit simulierter Maus angeklickt, normal und mit reduzierter Bewegung.
- **Rest:** Programmwahl, Vergleich, Themen, Mac und Windows, Leertaste, flache Ansicht. Breiten 1440, 1024, 820 und 375 Pixel.
- **Ausdruck:** als PDF aus Chrome, drei Seiten. Nicht auf Papier.
- **Stationen 1 bis 9** nach dem Umzug der Namenslisten geöffnet: keine Fehler, alle Listen gefüllt.

**Nicht geprüft:** die Tasten in den Programmen selbst, denn keines wurde geöffnet. Wie das Klappern klingt. Firefox, Safari, echte Handys, Screenreader.
