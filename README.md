# Enneagramm-Kompass

Ein Selbsttest zu den neun Typen des Enneagramms, als statische Webseite für GitHub Pages.

- 69 Fragen in vier Teilen, etwa 15 Minuten:
  1. Screening: 45 Aussagen.
  2. Vertiefung: 10 Fragen, angepasst an die drei stärksten Typen.
  3. Instinkte: 12 Fragen.
  4. Kontrolle: 2 Fragen.
- Am Ende stehen ein Kurzergebnis und ein Ergebniscode im Format `EK1-…`. Der Code enthält nur die Antworten, keinen Namen.
- Es gibt keinen Server, keine Cookies, kein Tracking und keine externen Ressourcen. Zwischenstände liegen nur im `localStorage` des Browsers.
- Der Test ist eine Orientierung, kein validiertes Verfahren und keine Diagnose. Mehr dazu in [hinweise.html](hinweise.html).

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Einstieg |
| `app.js` | Oberfläche und Ablauf |
| `kern.js` | Auswertung und Ergebniscode |
| `fragen.de.js` | Fragen und Ergebnistexte (automatisch erzeugt) |
| `style.css` | Gestaltung |
| `hinweise.html` | Datenschutz, Grenzen und Quellen |
| `robots.txt` | sperrt Suchmaschinen aus |

## Lokal ausprobieren

`index.html` im Browser öffnen. Ein Webserver ist nicht nötig.
