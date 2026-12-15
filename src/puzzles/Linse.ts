import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { param, type PuzzleFabrik } from './types';

/**
 * Ilka: drei Linsenringe nach den Sternenströmungen ausrichten.
 * Ein Ring antippen dreht ihn um einen Schritt – und den nächstinneren gleich mit.
 * Ziel: alle Öffnungen nach oben, damit das Licht durchgeht.
 */
export const linse: PuzzleFabrik = (k) => {
  const ringe = param<number>(k, 'ringe', 3);
  const schritte = param<number>(k, 'schritte', 6);
  const pos = Array.from({ length: ringe }, () => 1 + Math.floor(Math.random() * (schritte - 1)));
  const { scene: s, bereich: b } = k;
  const cx = b.centerX, cy = b.centerY + b.height * 0.04;
  const maxR = Math.min(b.width, b.height) * 0.44;
  const breite = maxR / (ringe + 1);
  const g = s.add.graphics();
  let markiert = -1, fertig = false;

  const radius = (i: number) => maxR - i * breite * 1.05;

  const male = () => {
    g.clear();
    const ok = pos.every((p) => p === 0);
    // Lichtstrahl von oben
    g.fillStyle(CONFIG.farben.messingHell, ok ? 0.45 : 0.12).fillTriangle(cx - 14, b.y, cx + 14, b.y, cx, cy);
    for (let i = 0; i < ringe; i++) {
      const rr = radius(i) - breite / 2;
      const winkel = -Math.PI / 2 + (pos[i] / schritte) * Math.PI * 2;
      const luecke = Math.PI / schritte * 0.7;
      g.lineStyle(breite * 0.8, i === markiert ? CONFIG.farben.messingHell : [0x8a6a3a, 0x6e5530, 0x56442a][i % 3], 1);
      g.beginPath();
      g.arc(cx, cy, rr, winkel + luecke, winkel - luecke + Math.PI * 2, false);
      g.strokePath();
      // Sternmarken auf dem Ring
      for (let n = 0; n < schritte; n++) {
        const a = winkel + (n / schritte) * Math.PI * 2;
        if (n === 0) continue;
        g.fillStyle(0xefe2c4, 0.7).fillCircle(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3);
      }
    }
    g.fillStyle(ok ? 0xfff2c0 : 0x2f5e63, 1).fillCircle(cx, cy, breite * 0.6);
    k.status(`Ring antippen = drehen (der nächstinnere dreht mit). Öffnungen nach oben ausrichten.`);
  };

  const zone = s.add.zone(cx - maxR, cy - maxR, maxR * 2, maxR * 2).setOrigin(0).setInteractive();
  zone.on('pointerup', (p: Phaser.Input.Pointer) => {
    if (fertig) return;
    const d = Math.hypot(p.x - cx, p.y - cy);
    const i = Math.floor((maxR - d) / (breite * 1.05));
    if (i < 0 || i >= ringe) return;
    pos[i] = (pos[i] + 1) % schritte;
    if (i + 1 < ringe) pos[i + 1] = (pos[i + 1] + 1) % schritte;
    markiert = -1;
    Sound.ton(330 + i * 110, 0.12, 'triangle', 0.06);
    male();
    if (pos.every((q) => q === 0)) { fertig = true; k.geloest(); }
  });

  male();
  return {
    tipp() {
      markiert = pos.findIndex((p) => p !== 0);
      male();
      return 'Von außen nach innen arbeiten: Der markierte Ring ist als Nächstes dran.';
    }
  };
};
