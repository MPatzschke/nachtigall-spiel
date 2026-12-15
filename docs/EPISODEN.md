# Neue Episode anlegen (ohne Code)

1. `public/episodes/episode01.json` kopieren, z. B. nach `episode02.json`.
2. `id` muss zum Eintrag in `public/episodes/index.json` passen (dort steht auch das Paket).
3. Prüfen: `npm run validate:episodes`
4. Fertig. Im Dev-Server sofort sichtbar, beim Deployment nur die JSON-Datei hochladen.

## Felder

| Feld | Pflicht | Bedeutung |
|---|---|---|
| `id`, `titel`, `spielprinzip` | ja | Stammdaten |
| `start` | nein | erste Szene (sonst die erste im Array) |
| `naechste` | nein | ID der Folge-Episode |
| `wertung` | nein | `hinweis_kostet`, `fehler_pro_punkt` |
| `boni` | bei Bonus | `{ "id": { "titel", "text", "erlass" } }` |
| `szenen[]` | ja | siehe unten |

**Szene:** `id`, `ort`, `zeilen[]`, optional `hintergrund` (Schlüssel aus `assets.json`), `aufgabe`, `raetsel[]`,
`objekte[]`, `wahl[]`, `folge`, `cliffhanger`.

**Zeile:** `sprecher` (Ilka, Bosco, Quirl, Odalys, Konsul Dunmore, Unbekannt …; Klammerzusätze wie „(Funk)“ sind erlaubt),
`text`, optional `emotion`: `neutral | froh | besorgt | entschlossen`. Die Stille (`Unbekannt`/`Stille`) wird automatisch klein
und kursiv gesetzt.

**Rätsel:** `id`, `typ`, `figur`, `hinweis`, optional `titel`, `pos` `[x, y]` (0–1), `belohnung` (`"prisma"` zählt oben),
`voraussetzung` (Rätsel-IDs), `gesperrt_text`, `erfolg` (eine Zeile), `parameter` (je Typ):

| typ | Figur | parameter |
|---|---|---|
| `bruecke` | Quirl | `raster` (Zeilen aus `# . W S Z`), `buendel` |
| `pflanze` | Odalys | `loesung` (Bitmasken N1 O2 S4 W8, 0 = Füllstück), `start`, `ziel` (Zeilen) |
| `code` | Bosco | `lampen` (2–6), `runden` (Längen, z. B. `[3,4,5]`) |
| `linse` | Ilka | `ringe`, `schritte` |
| `auswahl` | alle | `frage`, `optionen[]`, `loesung` (Index) |
| `reihenfolge` | alle | `frage`, `elemente[]` (richtige Reihenfolge) |
| `schleichen` | Quirl | `raster` (`# . D S Z`, D = Schatten), `wachen[]` (`pfad`, `reichweite`, bei Drehwache `start` 0–3). Lösbarkeit prüfen: `findeWeg` in `schleichenLogik.ts` |
| `feilschen` | Bosco | `ware`, `haendler`, `grenze` (geheimer Mindestpreis), `min`, `max`, `schritt`, `runden` |
| `chiffre` | Bosco | `klartext` (A–Z, Leerzeichen), `verschiebung`, `modus` (`caesar` oder `umkehr`), `hinweisText` |
| `schwarm` | Quirl | `schiffe`, `dauer` (s), `tempo`, `huelle` |
| `karte` | Ilka | `knoten[]` (`id`, `name`, `x`, `y` 0–1), `kanten` (`[von, nach]`), `start`, `ziel`, `rueckwaerts` |
| `takt` | alle | `treffer`, `tempo`, `zone`, `beschleunigung` |
| `team` | alle | `schritte[]` (`figur`, `aufgabe`, `optionen[]`, `loesung`): Figurwechsel im Rätsel |
| `schloss` | alle | `raeder[][]` (Symbole), `loesung[]` (Indizes), `hinweise[]` |
| `kartenwahl` | alle | `frage`, `karten[]` (`name`, `stroemung`: uhrzeiger/gegen/kreuz/keine, `verblasst`), `loesung` (Index): gezeichnete Karten zum Antippen |

## Stilregeln (werden vom Prüfskript gemeldet)

4 Szenen · mind. 1 Rätsel pro Crewmitglied · 1 Wahl mit kleinem Bonus · Cliffhanger · Die Stille spricht nur in
Ein-Wort-Fragmenten · Ton warm, abenteuerlustig, trockener Humor, familientauglich, keine Gewaltdetails.

Hinweis: Episode 1 wurde um ein Ilka-Rätsel (`linse`) ergänzt, damit jede Figur ein Rätsel hat.
