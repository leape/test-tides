# Gerätetests

Vorlage. Nach dem Test in das Tides-Repo unter `docs/device-tests.md` übernehmen.

Pro Gerät und Kontext (Browser, installierte App) eine Spalte ausfüllen. Die Rohdaten aus „Ergebnis kopieren“ unten anhängen.

## Geräte

| Gerät | Betriebssystem | Browser |
|---|---|---|
| | | |

## Spracheingabe

| Prüfung | iOS Browser | iOS installiert | Android Browser | Android installiert |
|---|---|---|---|---|
| API vorhanden | | | | |
| Ergebnis kommt an | | | | |
| Watchdog nötig (stumm)? | | | | |
| On-Device angeboten (`processLocally` / `available()`) | | | | |
| Tastatur-Diktat funktioniert | | | | |

## Teilen an KI-Apps

| Prüfung | iOS Browser | iOS installiert | Android Browser | Android installiert |
|---|---|---|---|---|
| Teilen-Menü öffnet sich | | | | |
| ChatGPT erscheint / Text im Eingabefeld | | | | |
| Gemini erscheint / Text im Eingabefeld | | | | |
| Claude erscheint / Text im Eingabefeld | | | | |
| Le Chat erscheint / Text im Eingabefeld | | | | |
| 5.000 Zeichen vollständig (ENDE-MARKER da)? | | | | |
| 30.000 Zeichen vollständig (ENDE-MARKER da)? | | | | |
| Abbrechen ohne Fehlermeldung | | | | |

## Kopieren und App öffnen

| Prüfung | iOS Browser | iOS installiert | Android Browser | Android installiert |
|---|---|---|---|---|
| Kopieren funktioniert | | | | |
| Link öffnet App statt Website (ChatGPT / Gemini / Claude / Le Chat) | | | | |

## Speicher

| Prüfung | iOS | Android |
|---|---|---|
| Installierte App sieht Browser-Marker (gemeinsamer Speicher)? | | |
| `persist()` im Browser gewährt? | | |
| `persist()` in installierter App gewährt? | | |

## Folgen für Tides

- Spracheingabe:
- Teilen-Menü und Hilfetexte:
- Startdialog-Hinweis zur Installation:

## Rohdaten

