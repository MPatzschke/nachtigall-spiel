# Asset-Verzeichnis und Quellen

Alle Assets müssen selbst erstellt oder lizenzfrei sein. Jede neue Datei hier mit Quelle und Lizenz eintragen.

| Asset | Pfad | Quelle | Lizenz |
|---|---|---|---|
| Figuren-Porträts (Platzhalter, 4 Emotionen) | per Code: `src/art/Placeholders.ts` | eigene Arbeit | Projekt |
| Spielfiguren (Platzhalter) | per Code | eigene Arbeit | Projekt |
| Hintergründe deck/halle/turmspitze/menue (Platzhalter) | per Code | eigene Arbeit | Projekt |
| Soundeffekte | per Web Audio, `src/core/Sound.ts` | eigene Arbeit | Projekt |
| Schrift | Systemschrift (Georgia o. ä.) | Gerät | – |

## Bilder ersetzen

In `public/assets/assets.json` den Pfad eintragen, z. B. `"froh": "assets/figuren/ilka/froh.webp"`.

Empfehlungen: Porträts 720×880 px (Seitenverhältnis 9:11, Gesicht auf ca. 42 % Höhe, Kopf und Schultern),
Spielfiguren 144×288 px mit transparentem Hintergrund, Hintergründe 1920×1080 px (wichtige Inhalte mittig, für Hochformat
wird beschnitten). Format WebP oder PNG.

Art-Direction: semi-realistisch, handgemalt, Concept-Art-Anmutung, 1940er Retro-Sci-Fi-Kostüme (Fliegerleder, Messing,
Funkgerät-Röhren, Gärtnerkittel). Alle Gesichter frei erfunden, keine Ähnlichkeit zu realen Personen oder bekannten Figuren.
