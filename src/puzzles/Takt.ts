import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { param, type PuzzleFabrik } from './types';

/** Takt/Timing: Marker läuft im Kreis, tippe wenn er im leuchtenden Abschnitt ist. */
export const takt: PuzzleFabrik = (k) => {
  const treffer = param<number>(k, 'treffer', 3);
  let tempo = param<number>(k, 'tempo', 2);
  let zone = param<number>(k, 'zone', 0.5);
  const beschleunigung = param<number>(k, 'beschleunigung', 1.12);
  const { scene: s, bereich: b } = k;
  const R = Math.min(b.width, b.height) * 0.38, cx = b.centerX, cy = b.centerY;
  const g = s.add.graphics();
  let w = 0, ziel = Math.PI, erfolg = 0, fertig = false, sperre = 0;
  const diff = (a: number, c: number) => { let d = (a - c) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return Math.abs(d); };

  const male = () => {
    g.clear();
    g.lineStyle(10, 0x2a3338, 1).strokeCircle(cx, cy, R);
    g.lineStyle(14, k.farbe, 0.95).beginPath().arc(cx, cy, R, ziel - zone, ziel + zone).strokePath();
    const mx = cx + Math.cos(w) * R, my = cy + Math.sin(w) * R;
    g.fillStyle(0xfff2c0, 1).fillCircle(mx, my, 16);
    for (let i = 0; i < treffer; i++) g.fillStyle(i < erfolg ? CONFIG.farben.messingHell : 0x3b3a35, 1).fillCircle(cx + (i - (treffer - 1) / 2) * 40, cy, 13);
  };
  const update = (_t: number, dt: number) => {
    if (fertig) return;
    w += (tempo * dt) / 1000;
    sperre = Math.max(0, sperre - dt);
    male();
  };
  s.events.on('update', update);
  s.events.once('shutdown', () => s.events.off('update', update));

  const zoneTouch = s.add.zone(b.x, b.y, b.width, b.height).setOrigin(0).setInteractive();
  zoneTouch.on('pointerup', () => {
    if (fertig || sperre > 0) return;
    if (diff(w, ziel) <= zone) {
      erfolg++;
      Sound.ton(500 + erfolg * 120, 0.15, 'triangle', 0.08);
      tempo *= beschleunigung;
      ziel = w + Math.PI * (0.6 + Math.random() * 0.8);
      if (erfolg >= treffer) { fertig = true; k.geloest(); }
    } else {
      Sound.fehler();
      k.fehler();
      erfolg = Math.max(0, erfolg - 1);
      sperre = 250;
    }
    k.status(`Treffer: ${erfolg} von ${treffer}  ·  Tippe, wenn der Marker im Leuchtbogen ist.`);
  });
  k.status(`Treffer: 0 von ${treffer}  ·  Tippe, wenn der Marker im Leuchtbogen ist.`);
  return { tipp() { zone *= 1.4; tempo *= 0.85; return 'Der Leuchtbogen wird breiter und der Marker langsamer.'; } };
};
