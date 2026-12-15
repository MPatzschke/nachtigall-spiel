import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { param, type PuzzleFabrik } from './types';
import { findeWeg, gesehen, sichtZellen, wacheZustand, type Wache } from './schleichenLogik';

/**
 * Schleichen (rundenbasiert): Jeder Schritt (oder Warten per Tipp auf die eigene Zelle) lässt die Wachen einen Schritt machen.
 * Raster: # Wand, . Boden, D Schatten (unsichtbar), S Start, Z Ziel. Wachen sehen geradeaus bis zur Wand.
 */
export const schleichen: PuzzleFabrik = (k) => {
  const raster = param<string[]>(k, 'raster', ['S..Z']);
  const wachen = param<Wache[]>(k, 'wachen', []);
  const R = raster.length, C = raster[0].length;
  const { scene: s, bereich: b } = k;
  const zelle = Math.min(b.width / C, b.height / R);
  const ox = b.centerX - (zelle * C) / 2, oy = b.centerY - (zelle * R) / 2;
  let start: [number, number] = [0, 0];
  raster.forEach((z, r) => [...z].forEach((ch, c) => { if (ch === 'S') start = [r, c]; }));
  let pos: [number, number] = [...start], t = 0, fertig = false, tippZiel: string | null = null;
  const g = s.add.graphics();

  const male = () => {
    g.clear();
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const x = ox + c * zelle, y = oy + r * zelle, ch = raster[r][c];
      g.fillStyle(ch === '#' ? 0x56666f : ch === 'D' ? 0x0a0e10 : 0x2c2a26, 1).fillRect(x + 1, y + 1, zelle - 2, zelle - 2);
      if (ch === 'Z') g.fillStyle(CONFIG.farben.messing, 0.9).fillRect(x + zelle * 0.25, y + zelle * 0.25, zelle * 0.5, zelle * 0.5);
      if (ch === 'S') g.lineStyle(2, 0x7fa7a3, 0.8).strokeRect(x + 4, y + 4, zelle - 8, zelle - 8);
    }
    for (const w of wachen) for (const [r, c] of sichtZellen(raster, w, t)) {
      g.fillStyle(0xd05a3a, 0.3).fillRect(ox + c * zelle + 1, oy + r * zelle + 1, zelle - 2, zelle - 2);
    }
    for (const w of wachen) {
      const z = wacheZustand(w, t), cx = ox + (z.c + 0.5) * zelle, cy = oy + (z.r + 0.5) * zelle;
      g.fillStyle(0xb8402a, 1).fillCircle(cx, cy, zelle * 0.3);
      g.fillStyle(0xffe0a0, 1).fillCircle(cx + z.dc * zelle * 0.16, cy + z.dr * zelle * 0.16, zelle * 0.09);
    }
    if (tippZiel) {
      const [r, c] = tippZiel.split(',').map(Number);
      g.lineStyle(3, CONFIG.farben.messingHell, 1).strokeRect(ox + c * zelle + 4, oy + r * zelle + 4, zelle - 8, zelle - 8);
    }
    const px = ox + (pos[1] + 0.5) * zelle, py = oy + (pos[0] + 0.5) * zelle;
    g.fillStyle(k.farbe, 1).fillCircle(px, py, zelle * 0.26);
    g.lineStyle(2, 0x0d1418, 1).strokeCircle(px, py, zelle * 0.26);
    k.status('Tippe ein Nachbarfeld zum Schleichen, tippe dich selbst zum Warten. Rot = Sichtfeld. Dunkle Felder verbergen dich.');
  };

  const zone = s.add.zone(ox, oy, zelle * C, zelle * R).setOrigin(0).setInteractive();
  zone.on('pointerup', (p: Phaser.Input.Pointer) => {
    if (fertig) return;
    const c = Math.floor((p.x - ox) / zelle), r = Math.floor((p.y - oy) / zelle);
    const ch = raster[r]?.[c];
    if (ch === undefined || ch === '#') return;
    if (Math.abs(r - pos[0]) + Math.abs(c - pos[1]) > 1) return;
    pos = [r, c];
    t++;
    tippZiel = null;
    Sound.ton(200 + t * 6, 0.05, 'triangle', 0.03);
    if (gesehen(raster, wachen, r, c, t)) {
      Sound.fehler();
      k.fehler();
      s.cameras.main.flash(250, 200, 60, 40);
      pos = [...start];
      t = 0;
      male();
      k.status('Entdeckt! Zurück zum Start. Beobachte die Wege der Wachen.');
      return;
    }
    male();
    if (ch === 'Z') { fertig = true; k.geloest(); }
  });

  male();
  return {
    tipp() {
      const weg = findeWeg(raster, wachen, pos, t);
      if (!weg || !weg.length) return 'Von hier aus gibt es keinen sicheren Weg. Tippe auf „Zurück“ und starte neu.';
      const [r, c] = weg[0];
      tippZiel = `${r},${c}`;
      male();
      return r === pos[0] && c === pos[1] ? 'Warte hier einen Schritt (tippe dich selbst an).' : 'Das markierte Feld ist jetzt sicher.';
    }
  };
};
