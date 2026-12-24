# Anleitungen

Anleitungen zum Ausprobieren statt nur zum Lesen. Den Anfang macht FL Studio: 15 Stationen vom ersten Beat bis zum Mashup, jede mit einem spielbaren 3D-Gerät. Jede erledigte Station schaltet eine Spur in deinem Song frei.

![Startseite des FL-Studio-Kurses: eine Drum-Machine mit 16 beschrifteten Tasten](.github/startseite.jpg)

**[FL-Studio-Anleitungen.zip herunterladen](https://github.com/Borstwerk/Anleitungen/releases/latest/download/FL-Studio-Anleitungen.zip)** (1,5 MB, kostenlos)

## Warum es das gibt

Schon als Kind wollte Rainer Rohde mit Musik experimentieren. Als er sich später in FL Studio einarbeitete, wollte er beim Lernen sofort hören, was sich verändert, wenn er einen Regler dreht oder einen Schlag verschiebt. Aus dieser Idee entstand der erste interaktive Kurs von [BorstWerk](https://github.com/Borstwerk).

## Ausprobieren

1. [FL-Studio-Anleitungen.zip](https://github.com/Borstwerk/Anleitungen/releases/latest/download/FL-Studio-Anleitungen.zip) herunterladen. Was sich geändert hat, steht unter [Releases](https://github.com/Borstwerk/Anleitungen/releases).
2. Das ZIP vollständig entpacken. Die Ordner müssen zusammenbleiben.
3. Im entpackten Ordner `FL-Studio` die Datei `index.html` per Doppelklick im Browser öffnen.

Du brauchst weder Installation noch Anmeldung noch Internet. Die Seiten laden nichts nach und senden nichts. Häkchen und Einstellungen merkt sich nur dein Browser. FL Studio selbst ist nicht enthalten, für die Übungen auf den Seiten aber auch nicht nötig.

## Übersicht

| Programm | Inhalt |
|---|---|
| [FL Studio](FL-Studio/) | Lernpfad mit 15 Stationen, dazu Spickzettel und Vergleich der Editionen |

Rainer Rohde legte die Reihenfolge der Stationen fest, beurteilte die Entwürfe und testete die Übungen selbst. Claude, die KI von Anthropic, schrieb die Texte und den Code. [Wie der Kurs entstand](FL-Studio/Entstehung/) zeigt auch, warum eine fast stumme Taste erst beim Hinhören auffiel.

## Aufbau

```text
Anleitungen/
├── README.md                 diese Übersicht
├── AGENTS.md                 Regeln für KI-Agenten in diesem Repo
├── LICENSE                   MIT-Lizenz
└── <Programm>/
    ├── README.md             Übersicht aller Anleitungen und Ausgangslage
    ├── index.html            Einstieg
    ├── shared/               gemeinsamer Code, Schriften, fremde Bibliotheken
    └── <Anleitung>/
        ├── README.md         Zweck, Inhalt, Skills, Quellen, Prüfstand
        ├── index.html        die Seite
        ├── style.css         nur, was diese Seite besonders macht
        └── scripts/          eine Aufgabe pro Datei
```

Alles zu einem Programm, auch seine Plugins, steht in dessen Ordner. Anleitungen ohne festes Programm bekommen einen Themenordner. Ordnernamen bestehen aus Wörtern mit Bindestrich, ohne Leer- und Sonderzeichen.

## Arten von Anleitungen

Welche Art passt, hängt davon ab, was der Leser gerade will. Die Einteilung folgt den Doku-Skills aus KI-Regeln:

| Art | Leser will … | Skill |
|---|---|---|
| Tutorial | etwas Neues lernen, Schritt für Schritt | [tutorial](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/tutorial/SKILL.md) |
| How-to | eine konkrete Aufgabe erledigen | [how-to](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/how-to/SKILL.md) |
| Erklärung | verstehen, warum etwas so ist | [explanation-docs](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/explanation-docs/SKILL.md) |
| Nachschlagewerk | schnell ein Detail finden | [reference-docs](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/reference-docs/SKILL.md) |

Ein interaktiver Kurs wie der FL Studio Grundkurs ist ein Tutorial mit eingebetteten Erklärungen.

## Skills für neue Anleitungen

Die Skills liegen im öffentlichen Repo [Borstwerk/KI-Regeln](https://github.com/Borstwerk/KI-Regeln). Sie werden hier nur verlinkt, nicht kopiert, damit immer der aktuelle Stand gilt.

**Planen und schreiben**

- [docs-plan](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/docs-plan/SKILL.md): Zielgruppe, Art und Umfang festlegen
- [technical-writing](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/technical-writing/SKILL.md): präzise Fachtexte
- [natuerliches-schreiben](https://github.com/Borstwerk/KI-Regeln/blob/main/Schreiben/Skills/natuerliches-schreiben/SKILL.md): klares, natürliches Deutsch
- [adressatengerechte-kommunikation](https://github.com/Borstwerk/KI-Regeln/blob/main/Schreiben/Skills/adressatengerechte-kommunikation/SKILL.md): Ton und Tiefe für die Zielgruppe

**Visuell und interaktiv (HTML-Anleitungen)**

- [visual-answer](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/visual-answer/SKILL.md): wann sich Grafik oder Interaktion lohnt
- [frontend-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/frontend-design/SKILL.md): eigene Designrichtung pro Thema
- [design-system](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/design-system/SKILL.md): einheitliche Gestaltung, falls die Sammlung ein gemeinsames Aussehen bekommen soll
- [web-content](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/web-content/SKILL.md): Texte und Beschriftungen auf Webseiten
- [motion-design](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/motion-design/SKILL.md): Bewegung nur mit Zweck

**Prüfen**

- [docs-review](https://github.com/Borstwerk/KI-Regeln/blob/main/Dokumentationserstellung/Skills/docs-review/SKILL.md): inhaltliche Prüfung einer Anleitung
- [accessibility-review](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/accessibility-review/SKILL.md): Tastatur, Kontrast, Semantik
- [visual-verification](https://github.com/Borstwerk/KI-Regeln/blob/main/Webentwicklung/Skills/visual-verification/SKILL.md): gerenderte Seite auf verschiedenen Bildschirmgrößen prüfen
- [korrekturlektorat](https://github.com/Borstwerk/KI-Regeln/blob/main/Schreiben/Skills/korrekturlektorat/SKILL.md) und [deutsche-typografie](https://github.com/Borstwerk/KI-Regeln/blob/main/Schreiben/Skills/deutsche-typografie/SKILL.md): Rechtschreibung, Anführungszeichen, Striche

## Neue Anleitung anlegen

1. Ordner nach dem Schema oben anlegen. Gibt es das Programm noch nicht, auch dessen `README.md` mit Übersicht und Ausgangslage.
2. Art bestimmen und die passenden Skills lesen.
3. Anleitung schreiben, dazu ein `README.md` nach dem Muster von [FL-Studio/Plugins/README.md](FL-Studio/Plugins/README.md).
4. Im README festhalten, was geprüft wurde und was nicht.
5. Zeile im README des Programms ergänzen.

## Lizenz

Texte, Code und Gestaltung stehen unter der [MIT-Lizenz](LICENSE). Für three.js und die beiden Schriften gelten eigene Lizenzen, siehe [Fremde Bestandteile](FL-Studio/README.md#fremde-bestandteile).

FL Studio ist ein Produkt von Image-Line. Dieses Projekt ist unabhängig und nicht mit Image-Line verbunden.
