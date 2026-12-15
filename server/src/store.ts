import { promises as fs } from 'node:fs';
import path from 'node:path';

/**
 * Minimaler Datei-Speicher. Für Produktion durch eine Datenbank ersetzen
 * (z. B. Postgres/SQLite) – die Schnittstelle bleibt gleich.
 */
export interface Store {
  berechtigungen(spielerId: string): Promise<string[]>;
  gewaehre(spielerId: string, produkt: string, sessionId: string): Promise<void>;
  ladeStand(spielerId: string): Promise<unknown | null>;
  speichereStand(spielerId: string, stand: unknown): Promise<void>;
}

interface Daten {
  kaeufe: Record<string, { produkt: string; session: string; zeit: string }[]>;
  staende: Record<string, unknown>;
}

export function dateiStore(dir: string): Store {
  const datei = path.join(dir, 'db.json');
  let cache: Daten | null = null;
  let kette = Promise.resolve();

  const lade = async (): Promise<Daten> => {
    if (cache) return cache;
    try { cache = JSON.parse(await fs.readFile(datei, 'utf8')) as Daten; }
    catch { cache = { kaeufe: {}, staende: {} }; }
    return cache;
  };
  const schreibe = () => (kette = kette.then(async () => {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(datei + '.tmp', JSON.stringify(cache));
    await fs.rename(datei + '.tmp', datei);
  }));

  return {
    async berechtigungen(id) {
      return [...new Set(((await lade()).kaeufe[id] ?? []).map((k) => k.produkt))];
    },
    async gewaehre(id, produkt, session) {
      const d = await lade();
      const liste = (d.kaeufe[id] ??= []);
      if (liste.some((k) => k.session === session && k.produkt === produkt)) return; // idempotent
      liste.push({ produkt, session, zeit: new Date().toISOString() });
      await schreibe();
    },
    async ladeStand(id) {
      return (await lade()).staende[id] ?? null;
    },
    async speichereStand(id, stand) {
      (await lade()).staende[id] = stand;
      await schreibe();
    }
  };
}
