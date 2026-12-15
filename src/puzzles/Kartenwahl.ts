import Phaser from 'phaser';
import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { textStil } from '../ui/widgets';
import { param, type PuzzleFabrik } from './types';

interface Karte { name: string; stroemung: 'uhrzeiger' | 'gegen' | 'kreuz' | 'keine'; verblasst?: boolean; inseln?: string[] }

/** Ilka prüft gezeichnete Karten: Die Strömungspfeile verraten, welche echt ist. */
export const kartenwahl: PuzzleFabrik = (k) => {
  const karten = param<Karte[]>(k, 'karten', []);
  const loesung = param<number>(k, 'loesung', 0);
  const frage = param<string>(k, 'frage', 'Welche Karte ist echt?');
  const { scene: s, bereich: b } = k;
  s.add.text(b.centerX, b.y, frage, textStil(s, 0.025, CONFIG.farben.pergament, { align: 'center', wordWrap: { width: b.width * 0.94 } })).setOrigin(0.5, 0);
  const reihe = b.width > b.height * 1.1;
  const spalten = reihe ? karten.length : 2, zeilen = reihe ? 1 : Math.ceil(karten.length / 2);
  const oben = b.y + (reihe ? 60 : 84), hoehe = b.bottom - oben;
  const cw = Math.min(260, (b.width - 12 * (spalten - 1)) / spalten), ch = Math.min(reihe ? 300 : 240, (hoehe - 12 * (zeilen - 1)) / zeilen);
  const gesperrt = new Set<number>();
  const g = s.add.graphics();
  const namen: Phaser.GameObjects.Text[] = [];
  let fertig = false, gewaehlt = -1;

  const pos = (i: number) => ({
    x: b.centerX - ((spalten * cw + (spalten - 1) * 12) / 2) + (i % spalten) * (cw + 12),
    y: oben + Math.floor(i / spalten) * (ch + 12)
  });

  const pfeil = (x: number, y: number, ang: number, farbe: number, a: number) => {
    g.fillStyle(farbe, a).fillTriangle(x, y, x - Math.cos(ang - 0.45) * 13, y - Math.sin(ang - 0.45) * 13, x - Math.cos(ang + 0.45) * 13, y - Math.sin(ang + 0.45) * 13);
  };
  const ring = (cx: number, cy: number, r: number, uhrzeiger: boolean, farbe: number, a: number) => {
    const von = -2.4, bis = 2.6; // Bogen mit Lücke, Pfeilspitze am Ende
    g.lineStyle(3, farbe, a).beginPath();
    for (let t = 0; t <= 1; t += 0.03) {
      const w = uhrzeiger ? von + (bis - von) * t : bis - (bis - von) * t;
      const px = cx + Math.cos(w) * r, py = cy + Math.sin(w) * r;
      t === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
    }
    g.strokePath();
    const w = uhrzeiger ? bis : von, px = cx + Math.cos(w) * r, py = cy + Math.sin(w) * r;
    const tang = uhrzeiger ? w + Math.PI / 2 : w - Math.PI / 2;
    pfeil(px + Math.cos(tang) * 4, py + Math.sin(tang) * 4, tang, farbe, a);
  };

  const male = () => {
    g.clear();
    karten.forEach((kt, i) => {
      const { x, y } = pos(i), a = gesperrt.has(i) ? 0.35 : 1, ink = kt.verblasst ? 0.45 : 1;
      g.fillStyle(0xe6d6aa, a).fillRoundedRect(x, y, cw, ch, 8);
      g.lineStyle(i === gewaehlt ? 5 : 3, i === gewaehlt ? CONFIG.farben.messingHell : 0x7a5a2a, a).strokeRoundedRect(x, y, cw, ch, 8);
      const cx = x + cw / 2, cy = y + ch * 0.46, R = Math.min(cw, ch) * 0.3;
      const tinte = 0x3a2a14, blau = 0x1f5a7a;
      // Inseln
      for (const [dx, dy, r] of [[0, 0, R * 0.34], [-R * 1.35, R * 0.55, R * 0.16], [R * 1.3, -R * 0.5, R * 0.14]]) g.fillStyle(tinte, 0.75 * a * ink).fillCircle(cx + dx, cy + dy, r);
      switch (kt.stroemung) {
        case 'uhrzeiger': ring(cx, cy, R, true, blau, a * ink); ring(cx, cy, R * 1.6, true, blau, a * ink * 0.8); break;
        case 'gegen': ring(cx, cy, R, false, blau, a); ring(cx, cy, R * 1.6, false, blau, a * 0.8); break;
        case 'kreuz': {
          g.lineStyle(3, blau, a).beginPath();
          for (let t = 0; t <= 1; t += 0.02) { const w = t * Math.PI * 2; const px = cx + (Math.cos(w) * R * 1.7), py = cy + Math.sin(2 * w) * R * 0.9; t === 0 ? g.moveTo(px, py) : g.lineTo(px, py); }
          g.strokePath(); pfeil(cx + R * 1.7, cy - 2, -Math.PI / 2, blau, a); pfeil(cx - R * 1.7, cy + 2, Math.PI / 2, blau, a); break;
        }
        default: // nur Zierrat: Kompassrose und Wellen
          g.lineStyle(2, tinte, 0.7 * a);
          for (let n = 0; n < 8; n++) { const w = (n * Math.PI) / 4; g.beginPath().moveTo(cx + Math.cos(w) * R * 0.5, cy + Math.sin(w) * R * 0.5).lineTo(cx + Math.cos(w) * R * 1.6, cy + Math.sin(w) * R * 1.6).strokePath(); }
          g.strokeCircle(cx, cy, R * 1.6);
      }
    });
  };

  karten.forEach((kt, i) => {
    const { x, y } = pos(i);
    const t = s.add.text(x + cw / 2, y + ch - 8, kt.name, textStil(s, 0.02, 0x3a2a14, { fontStyle: 'bold', align: 'center', wordWrap: { width: cw - 12 } })).setOrigin(0.5, 1).setAlpha(kt.verblasst ? 0.55 : 1);
    namen.push(t);
    s.add.zone(x, y, cw, ch).setOrigin(0).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (fertig || gesperrt.has(i)) return;
      gewaehlt = i;
      if (i === loesung) { fertig = true; male(); Sound.erfolg(); k.geloest(); }
      else { Sound.fehler(); k.fehler(); gesperrt.add(i); gewaehlt = -1; namen[i].setAlpha(0.35); male(); k.status('Das ist eine Fälschung. Schau auf die Pfeile.'); }
    });
  });
  male();
  k.status('Tippe die Karte an, die du für echt hältst.');
  return {
    tipp() {
      const falsch = karten.findIndex((_, i) => i !== loesung && !gesperrt.has(i));
      if (falsch >= 0) { gesperrt.add(falsch); namen[falsch].setAlpha(0.35); male(); }
      return 'Ilka legt eine Fälschung zur Seite. Achte auf die Richtung der Pfeile um die Inseln.';
    }
  };
};
