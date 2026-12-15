# Architektur

```
nachtigall/
├─ index.html               Einstieg, Canvas + DOM-Overlay
├─ public/                  wird 1:1 ausgeliefert, zur Laufzeit geladen (ohne Rebuild änderbar)
│  ├─ episodes/index.json   Katalog: Reihenfolge, Titel, Datei, Paket
│  ├─ episodes/episodeNN.json  Story-Daten je Folge (Deutsch)
│  ├─ assets/assets.json    Asset-Pfade (Porträts je Emotion, Spielfiguren, Hintergründe)
│  └─ legal/                Impressum, Datenschutz, Widerruf, AGB, Credits
├─ src/
│  ├─ main.ts               Phaser-Setup, Hoch-/Querformat, Drehung
│  ├─ core/                 Logik ohne Darstellung
│  │  ├─ types.ts           Datenmodell der Episoden-JSONs
│  │  ├─ EpisodeLoader.ts   lädt Katalog + Episoden per fetch, prüft Verweise
│  │  ├─ SaveManager.ts     localStorage-Spielstand (versioniert), optionaler Server-Sync
│  │  ├─ BackendClient.ts   REST-Client (Spielstand, Käufe, Checkout); offline ohne VITE_API_BASE
│  │  ├─ Entitlements.ts    Freischaltung: Paket gekauft + Vorgänger abgeschlossen
│  │  ├─ Products.ts        Produktanzeige (Preise maßgeblich bei Stripe)
│  │  ├─ Assets.ts          echte Bilder laden, sonst Platzhalter erzeugen; Sprecher → Figur
│  │  └─ Sound.ts           synthetische Klänge (Web Audio)
│  ├─ art/Placeholders.ts   gemalt wirkende Silhouetten/Hintergründe per Canvas
│  ├─ puzzles/              Rätseltypen; registry.ts ordnet "typ" aus JSON zu
│  ├─ scenes/               Boot → Menu → Episode (+ Puzzle-Overlay) → Result
│  └─ ui/                   Dialogfeld, Knöpfe, Rahmen, DOM-Overlays (Shop, Einstellungen)
├─ server/                  Node/Express: Stripe Checkout, Webhook, Spielstand-API
├─ scripts/validate-episodes.mjs  prüft JSONs gegen Katalog und Stilregeln
└─ docs/                    diese Doku, Episoden-Anleitung
```

## Ablauf einer Episode

`EpisodeScene` ist eine kleine Zustandsmaschine über die Szenen im JSON:

1. **zeilen** werden als Dialog gezeigt (Porträt nach `sprecher` + `emotion`).
2. Hat die Szene **raetsel**, folgt die Erkundung: Hotspots (Rätsel) und Objekte (`objekte`, nur Dialog).
   Die Figur läuft per Tippen, oben wechselt man die Crew. Jedes Rätsel braucht die zuständige `figur`.
   `voraussetzung` sperrt Rätsel, bis andere gelöst sind. Das Rätsel läuft in der Overlay-Szene `PuzzleScene`.
3. **wahl** zeigt Entscheidungen; `bonus` wird gespeichert (in `boni` beschrieben).
4. Danach `folge`. Gibt es keine Folge mehr, endet die Episode mit dem **cliffhanger**.

Sterne: 3 − (Tipps × `hinweis_kostet` + Fehler ÷ `fehler_pro_punkt`) + Bonus-`erlass`, mindestens 1.

## Erweiterbarkeit

* **Neue Episode:** JSON in `public/episodes/` ablegen und in `index.json` eintragen. Kein Build nötig.
* **Neuer Rätseltyp** (z. B. Schleichen, Handel, Raumkampf): einmal `PuzzleFabrik` schreiben und in
  `puzzles/registry.ts` eintragen. Danach ist er in allen Episoden-JSONs nutzbar. Bis dahin können Episoden die
  generischen Typen `auswahl` und `reihenfolge` nutzen. Unbekannte Typen werden erzählt übersprungen, nicht abgestürzt.
* **Echte Grafik:** Pfade in `public/assets/assets.json` eintragen; fehlende Varianten bleiben Platzhalter.

## Monetarisierung und Sicherheit

* Client kennt nur Produkt-IDs. Preis = Stripe-Price-ID auf dem Server.
* Freischaltung erfolgt **nur** über den signaturgeprüften Stripe-Webhook (`checkout.session.completed`, `paid`).
* Der Client cached Käufe für Offline-Spiel; der Server ignoriert Käufe im hochgeladenen Spielstand.
* Spieler-ID statt Konto (datensparsam); Kaufwiederherstellung über die ID. Für echte Konten später: Login-Anbieter
  vor `/api/*` schalten und die ID daran binden.
* Widerrufsverzicht für digitale Inhalte: Checkbox im Shop, Zeitstempel in den Stripe-Metadaten.
