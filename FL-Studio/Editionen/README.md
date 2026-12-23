# Editionen

Seite zum Nachschlagen. Jede Edition von FL Studio enthält alles aus den kleineren, wie Puppen in einer Matroschka. Vier Puppen singen ein Lied, und jede übernimmt den Teil, den ihre Edition dazubringt.

- **Zielgruppe:** alle, die FL Studio testen und überlegen, welche Edition sie brauchen
- **Art:** Entscheidungshilfe und Nachschlagewerk
- **Stand:** 23.12.2026. **Preise veralten schnell.**

## Öffnen

`index.html` per Doppelklick im Browser öffnen. Der ganze Ordner `FL-Studio` muss zusammenbleiben, siehe [Übersicht](../README.md).

## Inhalt

| Abschnitt | Inhalt |
|---|---|
| Puppen | Edition wählen, singen lassen, ineinanderstecken und auspacken |
| Was hast du vor? | 16 Ziele zum Anhaken. Heraus kommen die kleinste passende Edition, die Ziele, die den Ausschlag geben, und die Edition, die ohne sie genügt |
| Was jede Größe dazubringt | alle 40 Plugins, die nicht in jeder Edition stecken, und sechs Zahlen im Vergleich |
| Welche Edition brauchen diese Stationen? | eigene Einschätzung für den Lernpfad |
| Bezahlen und wechseln | Preise, Updates, Wechsel, Ratenkauf, Bildungslizenz |
| Erst testen, dann kaufen | vier Schritte mit der Testversion |

## Preise aktualisieren

Nur `scripts/prices.js` ändern: Datum und Beträge von der [Preisseite](https://www.image-line.com/fl-studio/pricing). Bühne, Ergebnis und Tabelle folgen daraus. Ist `now` gleich `regular`, verschwindet das „statt“.

## Gut zu wissen

- **Formanten:** Beim Autotune hält schon Pitcher aus Producer die Formanten. Erst wer Tonhöhe und Formant frei verschieben will, braucht Pitch Shifter oder PitchHiker aus All Plugins.
- **Ratenkauf:** „Rent-to-Own“ enthält ein FL-Cloud-Abo, das danach weiterläuft.
- **Keine Kaufempfehlung:** Das Ergebnis folgt allein aus den angehakten Zielen.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `scripts/prices.js` | Preise mit Datum |
| `scripts/editions.js` | die vier Editionen und was jede dazubringt |
| `scripts/goals.js` | Ziele und die Regel, welche Edition sie brauchen |
| `scripts/edition-store.js` | Speichern und Laden, prüft den Inhalt |
| `scripts/tables.js` | baut Ziele, Listen und Tabellen aus den Daten |
| `scripts/nesting.js` | Größen der Puppen und ihr Weg ineinander |
| `scripts/choir.js` | das Lied in vier Mischungen |
| `scripts/doll-shape.js` | Umriss, Farben und Zeichen der Puppen |
| `scripts/doll-parts.js`, `doll-choir.js` | Bauteile und Verhalten in 3D |
| `scripts/flat-dolls.js` | flache Ansicht |
| `scripts/app.js` | verbindet alles |

## Verwendete Skills

Aus [KI-Regeln](https://github.com/Borstwerk/KI-Regeln):

| Skill | Wofür |
|---|---|
| [explanation-docs](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/explanation-docs/SKILL.md) | Regeln erklären, Einschätzung von Angaben des Herstellers trennen |
| [reference-docs](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/reference-docs/SKILL.md) | Listen und Tabellen mit festen Spalten |
| [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md) | ein auffälliges Element, das den Inhalt erklärt |
| [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md) | Ineinanderstecken zeigt, was worin enthalten ist, ruhige Variante ohne Bewegung |

## Quellen

- [Image-Line: Preise](https://www.image-line.com/fl-studio/pricing), abgelesen am 23.12.2026
- [Handbuch: Editionen im Vergleich](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_editions.htm), Stand 6.12.2026, und [Editionen und Testversion](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/app_feature.htm)
- Handbuch: [Pitcher](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Pitcher.htm), [PitchHiker](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/PitchHiker.htm), [Pitch Shifter](https://www.image-line.com/fl-studio-learning/fl-studio-online-manual/html/plugins/Pitch%20Shifter.htm)
- [Image-Line: Lifetime Free Updates](https://www.image-line.com/fl-studio/lifetime-free-updates)
- [Image-Line: Rent-to-Own](https://www.image-line.com/fl-studio/pricing/rent-to-own) und [Bedingungen](https://www.image-line.com/legal/rent-to-own)
- [Image-Line: Bildungslizenzen](https://www.image-line.com/academic-educational-licenses)

Dass sich Zahlungen beim Ratenkauf nach einer Pause anrechnen lassen, steht in den Fragen und Antworten auf der Rent-to-Own-Seite, mit einer Bedingung: mindestens alle 18 Monate einmal im Konto anmelden.

## Prüfstand

- **Fakten:** Alle 40 Plugins, die nicht in jeder Edition stecken, automatisch mit der Tabelle im Handbuch verglichen, dazu die Zahlen auf der Preisseite. Preise am 23.12.2026 im Browser abgelesen.
- **Ziele:** 500 zufällige Auswahlen ergeben immer die kleinste passende Edition.
- **Geprüft im eingebauten Browser der Claude-App (Chromium, lokaler Server):** 1440, 1024, 820 und 375 Pixel Breite, ohne waagerechten Überlauf bei 1024, 820 und 375. Puppen in 3D angeklickt, von vorn, hinten und unten, Ineinanderstecken mit Zwischenschritten, flache Ansicht.
- **Lied:** in beiden Ansichten gestartet, alle vier Mischungen gemessen, höchster Ausschlag 0,8. Der Wechsel zwischen den Editionen behält die Stelle im Lied.
- **Geprüft per Datei-Adresse:** Chrome ohne Oberfläche, normal, mit reduzierter Bewegung, ohne WebGL und mit unbrauchbarem Speicherinhalt.
- **Einschätzung, keine Angabe von Image-Line:** welche Edition die Stationen brauchen und welche Edition ein Ziel verlangt, wenn es auch auf Umwegen ginge.
- **Nicht geprüft:** Preis eines späteren Wechsels, Höhe der Raten und des Bildungsrabatts, Verhalten der Testversion in FL Studio selbst.
- **Nicht geprüft:** Klang mit dem Ohr, Edge, Safari, Firefox, echte Handys und Tablets, Screenreader, Farbkontraste mit einem Prüfwerkzeug.
- **Bekannte Grenze:** Auf dem Handy steht das Ergebnis unter allen Zielen, nicht daneben.
