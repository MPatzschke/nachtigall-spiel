import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { param, type PuzzleFabrik } from './types';

/** Quirl als Schutzschild: Trümmer abfangen, bis die Schiffe in Sicherheit sind. Ziehen bewegt den Schwarm. */
export const schwarm: PuzzleFabrik = (k) => {
  const anzahl = param<number>(k, 'schiffe', 3);
  const dauer = param<number>(k, 'dauer', 25);
  const tempo = param<number>(k, 'tempo', 1);
  const huelleMax = param<number>(k, 'huelle', 3);
  const { scene: s, bereich: b } = k;
  const g = s.add.graphics();
  const shipY = b.bottom - 36;
  const shipX = (i: number) => b.x + (b.width * (i + 1)) / (anzahl + 1);
  let hp: number[] = [], zeit = 0, spawn = 0, fertig = false, breit = b.width * 0.15, anzeige = 0;
  let sx = b.centerX, sy = b.bottom - 140;
  let brocken: { x: number; y: number; vx: number; vy: number; r: number; w: number }[] = [];
  let funken: { x: number; y: number; t: number }[] = [];
  const neu = () => { hp = Array(anzahl).fill(huelleMax); zeit = 0; spawn = 0; brocken = []; };
  neu();

  const update = (_t: number, dtms: number) => {
    if (fertig) return;
    const dt = Math.min(dtms, 50) / 1000;
    zeit += dt;
    spawn -= dt;
    if (spawn <= 0) {
      spawn = (0.95 - Math.min(0.5, zeit / dauer * 0.35)) / tempo;
      const ziel = Math.floor(Math.random() * anzahl);
      const x = b.x + 20 + Math.random() * (b.width - 40), y = b.y + 10, v = (110 + Math.random() * 50) * tempo;
      const dy = shipY - y, tt = dy / v;
      brocken.push({ x, y, vx: (shipX(ziel) - x) / tt, vy: v, r: 11 + Math.random() * 9, w: Math.random() * 6 });
    }
    for (const t of brocken) { t.x += t.vx * dt; t.y += t.vy * dt; t.w += dt * 3; }
    // Schild-Kollision (Ellipse)
    brocken = brocken.filter((t) => {
      const dx = (t.x - sx) / (breit / 2 + t.r), dy = (t.y - sy) / (28 + t.r);
      if (dx * dx + dy * dy < 1) { funken.push({ x: t.x, y: t.y, t: 0.3 }); Sound.surren(); return false; }
      if (t.y >= shipY - 10) {
        let best = 0;
        for (let i = 1; i < anzahl; i++) if (Math.abs(shipX(i) - t.x) < Math.abs(shipX(best) - t.x)) best = i;
        hp[best]--; funken.push({ x: t.x, y: t.y, t: 0.4 }); Sound.fehler();
        return false;
      }
      return true;
    });
    funken = funken.filter((f) => (f.t -= dt) > 0);
    if (hp.some((h) => h <= 0)) {
      k.fehler(); s.cameras.main.flash(200, 200, 60, 40); neu();
      k.status('Ein Schiff wurde getroffen! Der Schwarm sammelt sich neu …');
    } else if (zeit >= dauer) { fertig = true; k.geloest(); return; }
    anzeige -= dt;
    if (anzeige <= 0) { anzeige = 0.3; k.status(`Noch ${Math.ceil(dauer - zeit)} s  ·  Ziehe den Schwarm, fange die Trümmer ab.`); }

    g.clear();
    g.fillStyle(0x070d12, 0.6).fillRect(b.x, b.y, b.width, b.height);
    for (let i = 0; i < anzahl; i++) {
      const x = shipX(i);
      g.fillStyle(hp[i] > 1 ? 0xd9a441 : 0xc8573a, 1).fillTriangle(x - 20, shipY + 12, x + 20, shipY + 12, x, shipY - 16);
      for (let h = 0; h < huelleMax; h++) g.fillStyle(h < hp[i] ? 0x9fd36b : 0x3b3a35, 1).fillRect(x - 18 + h * 13, shipY + 18, 10, 4);
    }
    for (const t of brocken) { g.fillStyle(0x6e625a, 1).fillCircle(t.x, t.y, t.r); g.fillStyle(0x8a7d72, 1).fillCircle(t.x - 3, t.y - 3, t.r * 0.5); }
    for (const f of funken) g.fillStyle(0xfff2c0, f.t * 2.5).fillCircle(f.x, f.y, 12 + (0.4 - f.t) * 40);
    g.fillStyle(k.farbe, 0.9);
    for (let i = 0; i < 70; i++) {
      const a = i * 2.399 + zeit * 3, d = Math.sqrt(i / 70);
      g.fillEllipse(sx + Math.cos(a) * d * (breit / 2), sy + Math.sin(a) * d * 24, 7, 5);
    }
  };
  s.events.on('update', update);
  s.events.once('shutdown', () => s.events.off('update', update));

  const zone = s.add.zone(b.x, b.y, b.width, b.height).setOrigin(0).setInteractive({ draggable: false });
  const bewege = (p: Phaser.Input.Pointer) => { sx = Phaser.Math.Clamp(p.x, b.x + breit / 2, b.right - breit / 2); sy = Phaser.Math.Clamp(p.y, b.bottom - 260, b.bottom - 90); };
  zone.on('pointerdown', bewege).on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown) bewege(p); });
  k.status(`Noch ${dauer} s  ·  Ziehe den Schwarm, fange die Trümmer ab.`);
  void CONFIG;
  return { tipp() { breit *= 1.4; return 'Quirl streckt den Schwarm: das Schild ist jetzt breiter.'; } };
};
