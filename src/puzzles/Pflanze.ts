import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { param, type PuzzleFabrik } from './types';

/**
 * Odalys: Wurzeln zur versiegelten Tür leiten. Felder antippen dreht sie um 90°.
 * Bitmaske je Feld: N=1, O=2, S=4, W=8. parameter.loesung = Raster der Lösungsmasken (0 = beliebiges Füllstück).
 */
const N = 1, O = 2, S = 4, W = 8;
const drehe = (m: number) => ((m << 1) | (m >> 3)) & 15;

export const pflanze: PuzzleFabrik = (k) => {
  const loesung = param<number[][]>(k, 'loesung', [
    [0, 6, 10, 12, 0],
    [10, 9, 0, 5, 0],
    [0, 0, 0, 3, 10],
    [0, 0, 0, 0, 0]
  ]);
  const startZeile = param<number>(k, 'start', 1);
  const zielZeile = param<number>(k, 'ziel', 2);
  const R = loesung.length, C = loesung[0].length;
  const fueller = [5, 10, 3, 6, 12, 9];
  const masken = loesung.map((z) => z.map((m) => (m || fueller[Math.floor(Math.random() * fueller.length)])));
  const fest = new Set<string>();
  // zufällig verdrehen
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) masken[r][c] = drehe(masken[r][c]);
  }

  const { scene: s, bereich: b } = k;
  const zelle = Math.min((b.width * 0.8) / C, b.height / R);
  const ox = b.centerX - (zelle * C) / 2, oy = b.centerY - (zelle * R) / 2;
  const g = s.add.graphics();
  let fertig = false;

  const verbunden = () => {
    const ok = new Set<string>();
    if (!(masken[startZeile][0] & W)) return { ok, ziel: false };
    const q: [number, number][] = [[startZeile, 0]];
    ok.add(`${startZeile},0`);
    let ziel = false;
    while (q.length) {
      const [r, c] = q.shift()!;
      const m = masken[r][c];
      if (r === zielZeile && c === C - 1 && m & O) ziel = true;
      for (const [bit, dr, dc, gegen] of [[N, -1, 0, S], [O, 0, 1, W], [S, 1, 0, N], [W, 0, -1, O]] as const) {
        const nr = r + dr, nc = c + dc, id = `${nr},${nc}`;
        if (m & bit && nr >= 0 && nc >= 0 && nr < R && nc < C && masken[nr][nc] & gegen && !ok.has(id)) {
          ok.add(id);
          q.push([nr, nc]);
        }
      }
    }
    return { ok, ziel };
  };

  const male = () => {
    const { ok, ziel } = verbunden();
    g.clear();
    // Setzling links, Tür rechts
    g.fillStyle(0x6b8f3a, 1).fillCircle(ox - zelle * 0.35, oy + (startZeile + 0.5) * zelle, zelle * 0.2);
    g.fillStyle(ziel ? 0x9fd36b : 0x3a2a1c, 1).fillRoundedRect(ox + C * zelle + 6, oy + zielZeile * zelle + 4, zelle * 0.4, zelle - 8, 6);
    g.lineStyle(3, CONFIG.farben.messing, 1).strokeRoundedRect(ox + C * zelle + 6, oy + zielZeile * zelle + 4, zelle * 0.4, zelle - 8, 6);
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const x = ox + c * zelle, y = oy + r * zelle, cx = x + zelle / 2, cy = y + zelle / 2;
      g.fillStyle(0x221a12, 1).fillRect(x + 2, y + 2, zelle - 4, zelle - 4);
      if (fest.has(`${r},${c}`)) g.lineStyle(2, CONFIG.farben.messingHell, 0.8).strokeRect(x + 4, y + 4, zelle - 8, zelle - 8);
      const an = ok.has(`${r},${c}`);
      g.lineStyle(zelle * 0.16, an ? 0x8fcf5a : 0x6b4a2e, 1);
      const m = masken[r][c];
      for (const [bit, dx, dy] of [[N, 0, -1], [O, 1, 0], [S, 0, 1], [W, -1, 0]] as const) {
        if (m & bit) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (dx * zelle) / 2, cy + (dy * zelle) / 2); g.strokePath(); }
      }
      g.fillStyle(an ? 0x8fcf5a : 0x6b4a2e, 1).fillCircle(cx, cy, zelle * 0.1);
    }
    return ziel;
  };

  const zone = s.add.zone(ox, oy, zelle * C, zelle * R).setOrigin(0).setInteractive();
  zone.on('pointerup', (p: Phaser.Input.Pointer) => {
    if (fertig) return;
    const c = Math.floor((p.x - ox) / zelle), r = Math.floor((p.y - oy) / zelle);
    if (r < 0 || c < 0 || r >= R || c >= C || fest.has(`${r},${c}`)) return;
    masken[r][c] = drehe(masken[r][c]);
    Sound.ton(300 + r * 40 + c * 25, 0.1, 'triangle', 0.05);
    if (male()) { fertig = true; k.geloest(); }
  });

  k.status('Tippe Wurzelstücke an, um sie zu drehen. Leite das Wachstum vom Setzling zur Tür.');
  if (male()) { // sehr unwahrscheinlich bereits gelöst: ein Feld verdrehen
    masken[startZeile][0] = drehe(masken[startZeile][0]);
    male();
  }
  return {
    tipp() {
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const soll = loesung[r][c];
        if (soll && masken[r][c] !== soll) {
          masken[r][c] = soll;
          fest.add(`${r},${c}`);
          if (male()) { fertig = true; k.geloest(); }
          return 'Odalys richtet ein Wurzelstück für dich aus (eingerahmt).';
        }
      }
      return 'Alle Wurzeln liegen richtig.';
    }
  };
};
