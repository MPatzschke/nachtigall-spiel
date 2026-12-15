import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { param, type PuzzleFabrik } from './types';

/**
 * Quirl: Brücke über den eingestürzten Aufgang.
 * Felder antippen, um Drohnen-Bündel zu setzen. Fallwind-Felder (W) tragen nicht.
 * Layout per JSON: parameter.raster (Zeilen), S = Start, Z = Ziel, # = Fels, . = Abgrund, W = Fallwind.
 */
export const bruecke: PuzzleFabrik = (k) => {
  const raster = param<string[]>(k, 'raster', ['#..W..Z', '#.W..W#', 'S...W.#', '#W....#']);
  const buendel = param<number>(k, 'buendel', 8);
  const R = raster.length, C = raster[0].length;
  const { scene: s, bereich: b } = k;
  const zelle = Math.min(b.width / C, b.height / (R + 0.6));
  const ox = b.centerX - (zelle * C) / 2, oy = b.y + zelle * 0.6;
  const gesetzt = new Set<string>();
  const key = (r: number, c: number) => `${r},${c}`;
  let start: [number, number] = [0, 0], ziel: [number, number] = [0, C - 1];
  const g = s.add.graphics();
  const bugs = s.add.particles(0, 0, 'funke', { scale: { start: 0.25, end: 0 }, speed: 30, lifespan: 500, tint: k.farbe, emitting: false });
  let tippFeld: string | null = null;
  let fertig = false;

  raster.forEach((zeile, r) => [...zeile].forEach((ch, c) => {
    if (ch === 'S') start = [r, c];
    if (ch === 'Z') ziel = [r, c];
  }));

  const passierbar = (r: number, c: number, nurGesetzt: boolean) => {
    if (r < 0 || c < 0 || r >= R || c >= C) return false;
    const ch = raster[r][c];
    if (ch === 'S' || ch === 'Z') return true;
    if (ch === '.') return nurGesetzt ? gesetzt.has(key(r, c)) : true;
    return false;
  };

  const bfs = (nurGesetzt: boolean) => {
    const vor = new Map<string, string | null>([[key(...start), null]]);
    const q: [number, number][] = [start];
    while (q.length) {
      const [r, c] = q.shift()!;
      if (r === ziel[0] && c === ziel[1]) {
        const pfad: string[] = [];
        let p: string | null = key(r, c);
        while (p) { pfad.unshift(p); p = vor.get(p)!; }
        return pfad;
      }
      for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const n = key(r + dr, c + dc);
        if (!vor.has(n) && passierbar(r + dr, c + dc, nurGesetzt)) { vor.set(n, key(r, c)); q.push([r + dr, c + dc]); }
      }
    }
    return null;
  };

  const male = () => {
    g.clear();
    raster.forEach((zeile, r) => [...zeile].forEach((ch, c) => {
      const x = ox + c * zelle, y = oy + r * zelle;
      if (ch === '#' || ch === 'S' || ch === 'Z') {
        g.fillStyle(0x4a4038, 1).fillRect(x + 2, y + 2, zelle - 4, zelle - 4);
        g.lineStyle(2, 0x2a241f).strokeRect(x + 2, y + 2, zelle - 4, zelle - 4);
        if (ch !== '#') {
          g.fillStyle(ch === 'S' ? 0x7fa7a3 : CONFIG.farben.messing, 1).fillCircle(x + zelle / 2, y + zelle / 2, zelle * 0.18);
        }
      } else if (ch === 'W') {
        g.fillStyle(0x0a0f12, 1).fillRect(x + 2, y + 2, zelle - 4, zelle - 4);
        g.lineStyle(2, 0x6f8fa0, 0.6);
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          g.moveTo(x + zelle * 0.2, y + zelle * (0.25 + i * 0.22));
          g.lineTo(x + zelle * 0.8, y + zelle * (0.35 + i * 0.22));
          g.strokePath();
        }
      } else {
        g.fillStyle(0x070a0c, 1).fillRect(x + 2, y + 2, zelle - 4, zelle - 4);
        if (gesetzt.has(key(r, c))) {
          g.fillStyle(k.farbe, 0.9);
          for (let i = 0; i < 10; i++) {
            const bx = x + zelle * (0.18 + (i % 4) * 0.21), by = y + zelle * (0.3 + Math.floor(i / 4) * 0.22);
            g.fillEllipse(bx, by, zelle * 0.14, zelle * 0.1);
          }
        }
        if (tippFeld === key(r, c)) g.lineStyle(3, CONFIG.farben.messingHell, 1).strokeRect(x + 5, y + 5, zelle - 10, zelle - 10);
      }
    }));
    k.status(`Drohnen-Bündel übrig: ${buendel - gesetzt.size} von ${buendel}  ·  Tippen setzt, nochmal tippen holt zurück`);
  };

  const zone = s.add.zone(ox, oy, zelle * C, zelle * R).setOrigin(0).setInteractive();
  zone.on('pointerup', (p: Phaser.Input.Pointer) => {
    if (fertig) return;
    const c = Math.floor((p.x - ox) / zelle), r = Math.floor((p.y - oy) / zelle);
    const ch = raster[r]?.[c];
    if (ch === 'W') {
      Sound.fehler();
      k.fehler();
      bugs.explode(12, ox + (c + 0.5) * zelle, oy + (r + 0.5) * zelle);
      return;
    }
    if (ch !== '.') return;
    const id = key(r, c);
    if (gesetzt.has(id)) gesetzt.delete(id);
    else if (gesetzt.size < buendel) {
      gesetzt.add(id);
      Sound.surren();
      bugs.explode(8, ox + (c + 0.5) * zelle, oy + (r + 0.5) * zelle);
    } else {
      Sound.fehler();
      k.fehler();
      k.status('Keine Bündel mehr. Hol eins zurück, indem du ein gesetztes Feld antippst.');
      return;
    }
    if (tippFeld === id) tippFeld = null;
    male();
    if (bfs(true)) { fertig = true; k.geloest(); }
  });

  male();
  return {
    tipp() {
      const pfad = bfs(false);
      const naechstes = pfad?.find((p) => { const [r, c] = p.split(',').map(Number); return raster[r][c] === '.' && !gesetzt.has(p); });
      tippFeld = naechstes ?? null;
      male();
      return 'Das markierte Feld liegt auf dem kürzesten Weg. Fallwind meiden!';
    }
  };
};
