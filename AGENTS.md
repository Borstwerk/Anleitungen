# Regeln für Agenten

Dieses Repo sammelt Anleitungen. Vor jeder Arbeit [README.md](README.md) lesen, dort stehen Aufbau, Arten von Anleitungen und die passenden Skills.

## Skills

- Skills kommen aus [Borstwerk/KI-Regeln](https://github.com/Borstwerk/KI-Regeln). Vor dem Schreiben die für die Art der Anleitung passenden `SKILL.md` vollständig lesen.
- Skills nur verlinken, nicht in dieses Repo kopieren.
- Im README jeder Anleitung die tatsächlich benutzten Skills mit Link und Zweck auflisten.

## Arbeitsweise

- Aufbau: `<Programm>/<Anleitung>/`. Alles zu einem Programm, auch seine Plugins, gehört in dessen Ordner. Ein anderes Programm bekommt einen eigenen Ordner. Keine Dateien einer Anleitung im Repo-Root.
- Die Ausgangslage eines Programms (Version, Edition, Sprache der Oberfläche) steht in `<Programm>/README.md`. Vor dem Schreiben lesen und Anleitungen darauf abstimmen.
- Fremde Ordner nicht anfassen, wenn der Auftrag nur eine Anleitung betrifft.
- HTML-Anleitungen laufen per Doppelklick auf `index.html`, ohne Build, ohne Server und ohne Internet. Deshalb nur klassische Skripte, keine ES-Module und nichts von fremden Servern.
- Code, den mehrere Seiten brauchen, liegt in `<Programm>/shared/`. Eine Seite enthält nur, was sie besonders macht. Pro Datei eine Aufgabe.
- Bezeichner im Code auf Englisch, Kommentare und Texte auf Deutsch.
- Fremde Bibliotheken und Schriften mit Version und Lizenztext ablegen und im README des Programms nennen.
- Fakten zu Software (Menüpfade, Tastenkürzel, Funktionsnamen) gegen offizielle Dokumentation prüfen und die Quelle im README nennen.
- Im README unter „Prüfstand“ ehrlich trennen: was geprüft wurde, was nicht.
- Sprache: Deutsch, Leser mit „du“ ansprechen.
- Neue Anleitungen in der Tabelle im `README.md` des Programms eintragen.
