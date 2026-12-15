import { CONFIG } from './config';
import type { Episode, Katalog } from './types';

const cache = new Map<string, Episode>();
let katalog: Katalog | null = null;

async function json<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: 'no-cache' });
  const typ = r.headers.get('content-type') ?? '';
  if (!r.ok || typ.includes('text/html')) throw new Error(`Nicht gefunden: ${url}`);
  return (await r.json()) as T;
}

export const EpisodeLoader = {
  async katalog(): Promise<Katalog> {
    return (katalog ??= await json<Katalog>(CONFIG.episodenKatalog));
  },

  /** Lädt eine Episode zur Laufzeit. Gibt null zurück, wenn die Datei (noch) fehlt. */
  async episode(datei: string): Promise<Episode | null> {
    if (cache.has(datei)) return cache.get(datei)!;
    try {
      const ep = await json<Episode>(CONFIG.episodenOrdner + datei);
      const fehler = pruefe(ep);
      if (fehler.length) console.warn(`[Episode ${datei}]`, fehler);
      cache.set(datei, ep);
      return ep;
    } catch {
      return null;
    }
  },

  async verfuegbar(datei: string) {
    return (await this.episode(datei)) !== null;
  }
};

/** Leichte Plausibilitätsprüfung, damit Autor:innen Fehler in der Konsole sehen. */
export function pruefe(ep: Episode): string[] {
  const f: string[] = [];
  const ids = new Set(ep.szenen.map((s) => s.id));
  if (!ep.szenen.length) f.push('Keine Szenen.');
  for (const s of ep.szenen) {
    if (s.folge && !ids.has(s.folge)) f.push(`${s.id}: folge "${s.folge}" unbekannt`);
    for (const w of s.wahl ?? []) {
      if (!ids.has(w.folge)) f.push(`${s.id}: Wahl-Folge "${w.folge}" unbekannt`);
      if (w.bonus && !ep.boni?.[w.bonus]) f.push(`${s.id}: Bonus "${w.bonus}" nicht in boni definiert`);
    }
  }
  return f;
}
