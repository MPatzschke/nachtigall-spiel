// Reine Logik (ohne Phaser) für das Schleich-Rätsel, auch im Test-Skript nutzbar.
export interface Wache {
  /** Patrouillenpfad (hin und zurück). Ein einzelner Punkt = Wache dreht sich auf der Stelle. */
  pfad: [number, number][];
  reichweite?: number;
  /** Startrichtung bei Drehwachen: 0=N 1=O 2=S 3=W */
  start?: number;
}
const RICHT: [number, number][] = [[-1, 0], [0, 1], [1, 0], [0, -1]];

export function wacheZustand(w: Wache, t: number) {
  const n = w.pfad.length;
  if (n === 1) {
    const d = RICHT[((w.start ?? 0) + t) % 4];
    return { r: w.pfad[0][0], c: w.pfad[0][1], dr: d[0], dc: d[1] };
  }
  const p = 2 * (n - 1), k = t % p;
  const i = k < n ? k : p - k;
  const vor = k < n - 1;
  const j = vor ? i + 1 : i - 1;
  return { r: w.pfad[i][0], c: w.pfad[i][1], dr: Math.sign(w.pfad[j][0] - w.pfad[i][0]), dc: Math.sign(w.pfad[j][1] - w.pfad[i][1]) };
}

export function sichtZellen(raster: string[], w: Wache, t: number): [number, number][] {
  const z = wacheZustand(w, t);
  const out: [number, number][] = [[z.r, z.c]];
  for (let s = 1; s <= (w.reichweite ?? 3); s++) {
    const r = z.r + z.dr * s, c = z.c + z.dc * s;
    if (raster[r]?.[c] === undefined || raster[r][c] === '#') break;
    out.push([r, c]);
  }
  return out;
}

export function gesehen(raster: string[], wachen: Wache[], r: number, c: number, t: number) {
  for (const w of wachen) {
    for (const [wr, wc] of sichtZellen(raster, w, t)) {
      if (wr !== r || wc !== c) continue;
      const z = wacheZustand(w, t);
      const eigeneZelle = z.r === r && z.c === c;
      if (eigeneZelle || raster[r][c] !== 'D') return true;
    }
  }
  return false;
}

const ggt = (a: number, b: number): number => (b ? ggt(b, a % b) : a);
export function periode(wachen: Wache[]) {
  let p = 1;
  for (const w of wachen) {
    const q = w.pfad.length === 1 ? 4 : 2 * (w.pfad.length - 1);
    p = (p * q) / ggt(p, q);
  }
  return p;
}

/** Kürzester sicherer Weg vom Zustand (r,c,t) zum Ziel 'Z'. Gibt die Folgezellen zurück (gleiche Zelle = warten). */
export function findeWeg(raster: string[], wachen: Wache[], start: [number, number], t0 = 0): [number, number][] | null {
  const P = periode(wachen);
  const key = (r: number, c: number, t: number) => `${r},${c},${t % P}`;
  const vor = new Map<string, { von: string | null; r: number; c: number }>();
  vor.set(key(start[0], start[1], t0), { von: null, r: start[0], c: start[1] });
  const q: [number, number, number][] = [[start[0], start[1], t0]];
  while (q.length) {
    const [r, c, t] = q.shift()!;
    if (raster[r][c] === 'Z') {
      const weg: [number, number][] = [];
      let k: string | null = key(r, c, t);
      while (k) { const e: { von: string | null; r: number; c: number } = vor.get(k)!; if (e.von) weg.unshift([e.r, e.c]); k = e.von; }
      return weg;
    }
    for (const [dr, dc] of [[0, 0], ...RICHT]) {
      const nr = r + dr, nc = c + dc, nt = t + 1;
      const ch = raster[nr]?.[nc];
      if (ch === undefined || ch === '#') continue;
      if (gesehen(raster, wachen, nr, nc, nt)) continue;
      const nk = key(nr, nc, nt);
      if (vor.has(nk)) continue;
      vor.set(nk, { von: key(r, c, t), r: nr, c: nc });
      q.push([nr, nc, nt]);
    }
  }
  return null;
}
