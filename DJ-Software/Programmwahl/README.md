# Programmwahl

Seite für alle, die noch kein DJ-Programm haben. Sechs Programme stehen auf einer Castingbühne, jedes auf einer Falltür. Nach jeder Antwort fällt durch, was nicht passt. Wer nur unsicher ist, schaut halb heraus.

- **Zielgruppe:** Einsteiger ohne Programm oder mit Zweifeln am eigenen
- **Art:** Entscheidungshilfe und Nachschlagewerk
- **Stand:** 24.12.2026. **Preise veralten schnell.**

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der Ordner `DJ-Software` muss zusammenbleiben, weil alle Seiten `shared` benutzen.

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Casting | fünf Fragen: Gerät, Steuerung, Musikquelle, Wünsche, Geld. Ein Tipp auf einen Kandidaten zeigt, was für oder gegen ihn spricht. „Damit lernen“ stellt das Programm für den ganzen Kurs ein |
| Die Urteile | alle sechs mit Ausgabe, Preis und Begründung |
| Was die Bühne nicht weiß | Freunde, vorhandener Controller, Clubs |
| Alle Ausgaben | 16 Ausgaben im Vergleich, unabhängig von den Antworten |
| Erst testen | Demos und Probezeiten |

## So fällt ein Urteil

- **Keine Punkte.** Ein Programm passt, passt nicht oder ist unsicher. Von mehreren passenden Ausgaben zählt die günstigste.
- **Unsicher** heißt: Die gelesenen Seiten sagen dazu nichts.
- **Nicht genannt zählt als Nein.** Nennt der Hersteller einen Streamingdienst oder ein System nicht, fällt das Programm durch.
- **Passt nichts,** schlägt die Seite die eine Antwort vor, deren Änderung am meisten hilft.

## Preise aktualisieren

Nur `scripts/offers.js` ändern: Datum, Beträge und Fähigkeiten. Bühne, Urteile und Tabelle folgen daraus. Der Satz zum halben Preis von Traktor und die Liste unter „Erst testen“ stehen in `index.html`.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/offers.js` | Preise, Systeme und Fähigkeiten aller Ausgaben |
| `scripts/questions.js` | Fragen und Antworten, prüft gespeicherte Antworten |
| `scripts/judge.js` | die Regeln für ein Urteil und der Vorschlag, wenn nichts passt |
| `scripts/result-list.js` | Urteile und Tabelle als HTML |
| `scripts/casting-parts.js` | Podest, Falltüren, Schilder, Vorhang |
| `scripts/candidate.js` | ein Kandidat: stehen, halb herausschauen, fallen |
| `scripts/casting.js` | die Bühne in 3D |
| `scripts/flat-casting.js` | die Bühne als HTML |
| `scripts/casting-sound.js` | Geräusche beim Fallen und Auftauchen |
| `scripts/app.js` | verbindet alles |

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [explanation-docs](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/explanation-docs/SKILL.md) | Urteile begründen, Angaben der Hersteller von eigener Einschätzung trennen |
| [reference-docs](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/reference-docs/SKILL.md) | eine Quelle für jeden Wert, Tabelle mit festen Spalten, Lücken sichtbar lassen |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Fallen und Auftauchen zeigen die Folge einer Antwort, ruhige Fassung ohne Fall |

## Quellen

Alle gelesen am 24.12.2026.

- **VirtualDJ:** [Lizenzen im Vergleich](https://www.virtualdj.com/products/virtualdj/price.html), [Preise in Euro](https://www.virtualdj.com/buy/), [Software Comparison](https://www.virtualdj.com/wiki/Software%20Comparison.html), [Systeme](https://www.virtualdj.com/wiki/Minimum%20system%20requirements.html), [Home](https://virtualdj.com/products/virtualdj/home.html), [Funktionen](https://www.virtualdj.com/products/). Die Downloadseite nennt ältere Versionen von macOS als die Seite zu den Systemen. Hier steht die strengere Angabe.
- **djay:** [Was PRO enthält](https://help.algoriddim.com/topic/first-steps/free-vs-pro), Produktseiten für [Mac](https://www.algoriddim.com/djay-pro-mac), [Windows](https://www.algoriddim.com/djay-pro-windows), [iOS](https://www.algoriddim.com/djay-ios) und [Android](https://www.algoriddim.com/djay-android), [deutscher App Store](https://apps.apple.com/de/app/djay-dj-app-ai-mixer/id450527929). Der Store nennt mehrere Beträge ohne Zeitraum, am häufigsten 6,99 € und 49,99 €. Monat und Jahr sind daraus geschlossen.
- **rekordbox:** [Pläne und Preise](https://rekordbox.com/en/plan/), [Hardware Unlock](https://rekordbox.com/en/support/hardware-unlock/), [Fragen zu Version 7](https://rekordbox.com/en/support/faq/v7/), [Streaming](https://rekordbox.com/en/support/faq/streaming-7/), [Download](https://rekordbox.com/en/download/)
- **Serato:** [DJ Lite](https://serato.com/dj/lite), [DJ Pro](https://serato.com/dj/pro), [Preise](https://serato.com/dj/pro/pricing), [Geräte](https://serato.com/dj/hardware), [DJ für iOS](https://serato.com/dj/for-ios). [System Requirements](https://support.serato.com/hc/en-us/sections/200565990-System-Requirements) nur als Auszug aus der Suche gesehen. Preise nur in Dollar gefunden.
- **Traktor:** [Pro 4](https://www.native-instruments.com/de/products/traktor-pro), [Play](https://www.native-instruments.com/de/products/traktor-play). Die Systeme von Pro 4 und die Demo nur als Auszug aus der Suche gesehen. Ihre alten Seiten leiten inzwischen auf die Produktseite um.
- **Mixxx 2.6.1:** [Download](https://mixxx.org/download/), [Funktionen](https://mixxx.org/features/). Zu Stems siehe [Station 8](../Stems/README.md#quellen).

## Prüfstand

**Geprüft am 24.12.2026 in Chrome:** Aufruf per `file://` ohne Server und ohne fremde Anfragen.

- **Regeln:** alle 840 Kombinationen von Antworten durchgerechnet. Jedes Nein hat einen Grund, und kein „passt“ widerspricht den Angaben in `offers.js`. Sieben Fälle einzeln mit den Quellen verglichen.
- **Bühne:** jeden Kandidaten und jedes Schild in 3D mit simulierter Maus angeklickt, in der flachen Ansicht und mit reduzierter Bewegung jede Karte.
- **Rest:** Fragen, Leertaste, Übernahme des Programms in den Kurs. Breiten 1440, 1024, 820 und 375 Pixel.
- **Andere Seiten** nach der Änderung am gemeinsamen Fuß geöffnet: keine Fehler.

**Nicht geprüft:** ob die Angaben der Hersteller stimmen, denn kein Programm wurde geöffnet. Wie die Geräusche klingen. Firefox, Safari, echte Handys, Screenreader.
