# Nachtigall – Die Lichter des Treibgürtels

Browserspiel in Episoden im Stil einer Retro-Space-Opera der 1940er. TypeScript, Vite, Phaser 3.
Läuft auf Handy (Hoch- und Querformat) und Desktop. Spielstand in `localStorage`, Backend optional.

**Stand:** spielbarer Prototyp mit Episode 1 (Erkundung, 4 Rätsel, eine Wahl mit Bonus, Sterne, Cliffhanger).
Episoden 2–12 stehen im Katalog und erscheinen als „in Arbeit“, bis ihre JSON-Datei vorhanden ist.

**Testen mit anderen:** siehe [TESTEN.md](TESTEN.md). Standardmäßig baut das Projekt eine Testversion ohne Shop
(`VITE_TEST_BUILD=0` schaltet den Shop wieder ein).

## Schnellstart

```bash
npm install
npm run dev          # http://localhost:5173 (im WLAN auch vom Handy erreichbar)
```

Dev-Hilfen: `?alles=1` schaltet lokal alle Pakete und Folgen frei (nur im Dev-Server).
In der Konsole löst `__loese()` das gerade offene Rätsel.

```bash
npm run typecheck
npm run validate:episodes   # prüft alle Episoden-JSONs
npm run build               # Ergebnis in dist/
npm run preview
```

## Steuerung

Tippen bzw. Klicken: Dialog weiter, Orte untersuchen, Figur laufen lassen. Die Porträts oben wechseln die Figur.
Jedes Rätsel braucht die passende Figur. „Tipp“ hilft weiter und kostet einen Stern.

## Neue Episoden

Siehe [docs/EPISODEN.md](docs/EPISODEN.md). Kurz: JSON in `public/episodes/` legen und in `index.json` eintragen.
Kein Code und kein neuer Build nötig. Die Architektur steht in [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md).

## Grafik

Alle Bilder sind derzeit Platzhalter-Silhouetten, die zur Laufzeit erzeugt werden.
Echte Bilder werden in `public/assets/assets.json` eingetragen. Siehe [ASSETS.md](ASSETS.md).

## Backend und Zahlungen (optional)

```bash
cd server
cp .env.example .env     # Stripe-Schlüssel und Price-IDs eintragen
npm install
npm run dev              # http://localhost:8787
```

Im Spiel `.env` (Projektwurzel) anlegen: `VITE_API_BASE=http://localhost:8787`.

Stripe einrichten:
1. Im Stripe-Dashboard je Produkt einen **Einmalpreis** anlegen und die `price_…`-IDs in `server/.env` eintragen.
2. Webhook lokal testen: `stripe listen --forward-to localhost:8787/api/stripe/webhook`. Das ausgegebene `whsec_…` als
   `STRIPE_WEBHOOK_SECRET` eintragen.
3. Produktion: Webhook-Endpunkt `https://<server>/api/stripe/webhook` mit den Ereignissen `checkout.session.completed` und
   `checkout.session.async_payment_succeeded` anlegen.

Käufe werden **nur** serverseitig über den signaturgeprüften Webhook freigeschaltet. Ohne `VITE_API_BASE` läuft das Spiel
offline, und der Shop zeigt einen Hinweis statt eines Kaufknopfs.

API: `POST /api/checkout`, `POST /api/stripe/webhook`, `GET /api/entitlements/:id`, `GET|PUT /api/save/:id`, `GET /api/health`.
Der Datei-Speicher (`server/src/store.ts`) ist für Tests gedacht. Für Produktion durch eine Datenbank ersetzen.

## Deployment

**GitHub Pages (eingerichtet):** Jeder Push auf `main` baut und veröffentlicht das Spiel über
`.github/workflows/pages.yml`. Einmalig im Repo unter *Settings → Pages → Source* „GitHub Actions“ wählen.
Optional unter *Settings → Variables* `VITE_API_BASE` setzen, sobald der Server läuft. Prüfungen (Episoden,
Build, Server-Typecheck) laufen in `.github/workflows/ci.yml`.

**Frontend (statisch):** `npm run build` erzeugt `dist/`. Das funktioniert auf jedem statischen Hoster
(Netlify, Cloudflare Pages, GitHub Pages, eigener Webspace). Durch `base: './'` auch in Unterordnern.
`VITE_API_BASE` vor dem Build setzen. Episoden-JSONs liegen danach unter `dist/episodes/` und können dort
einzeln ausgetauscht oder ergänzt werden.

**Server:** jede Node-22-Umgebung (z. B. Render, Fly.io, Railway, eigener VPS):

```bash
cd server && npm ci && npm run build && npm start
```

Umgebungsvariablen aus `server/.env.example` setzen, `CLIENT_ORIGIN` und `CLIENT_URL` auf die Spiel-Domain stellen und
`DATA_DIR` auf einen dauerhaften Speicher legen (oder eine Datenbank anbinden).

## Rechtliches

Vorlagen unter `public/legal/`: Impressum, Datenschutzerklärung (DSGVO), Widerrufsbelehrung für digitale Inhalte
(mit Zustimmungs-Checkbox im Shop), AGB-Platzhalter, Credits. Altersempfehlung: ab 8 Jahren (eigene Einschätzung).
**Alle `[Platzhalter]` ersetzen und vor dem Start der Bezahlfunktion rechtlich prüfen lassen.**

## Monetarisierung

Episoden 1–2 gratis. Einmalkäufe: Paket I (3–6), Paket II (7–9), Paket III (10–12). Kosmetik: Schiffsfarben,
Crew-Outfits, Soundtrack-Pack. Optionales Unterstützer-Pack. Kein Pay-to-win, keine Lootboxen, keine Abos.
Die angezeigten Preise in `src/core/Products.ts` sind Beispielwerte.

## Lizenz und Inhalte

Welt, Figuren, Namen und Handlung sind originale Schöpfungen dieses Projekts. Verwendete Bibliotheken: siehe
`public/legal/credits.html`.
