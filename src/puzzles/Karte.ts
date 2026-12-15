import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { textStil } from '../ui/widgets';
import { param, type PuzzleFabrik } from './types';

interface Knoten { id: string; name: string; x: number; y: number }

/**
 * Strömungskarte (Ilka): Pfeile zeigen die Strömung. Fahre von Start nach Ziel immer MIT dem Pfeil.
 * Bei "rueckwaerts": die Karte wurde rückwärts gezeichnet, fahre GEGEN die Pfeile.
 */
export const karte: PuzzleFabrik = (k) => {
  const knoten = param<Knoten[]>(k, 'knoten', []);
  const kanten = param<[string, string][]>(k, 'kanten', []);
  const start = param<string>(k, 'start', knoten[0]?.id);
  const ziel = param<string>(k, 'ziel', knoten[knoten.length - 1]?.id);
  const rueck = param<boolean>(k, 'rueckwaerts', false);
  const { scene: s, bereich: b } = k;
  const pos = (n: Knoten) => ({ x: b.x + 40 + n.x * (b.width - 80), y: b.y + 30 + n.y * (b.height - 60) });
  const finde = (id: string) => knoten.find((n) => n.id === id)!;
  const erlaubt = (a: string, c: string) => kanten.some(([x, y]) => (rueck ? x === c && y === a : x === a && y === c));
  const g = s.add.graphics();
  const labels = knoten.map((n) => { const p = pos(n); return s.add.text(p.x, p.y + 26, n.name, textStil(s, 0.02, CONFIG.farben.pergament, { backgroundColor: 'rgba(13,20,24,0.6)', padding: { x: 4, y: 2 } })).setOrigin(0.5, 0); });
  let aktuell = start, weg = [start], fertig = false, tippKnoten: string | null = null;

  const male = () => {
    g.clear();
    for (const [a, c] of kanten) {
      const p = pos(finde(a)), q = pos(finde(c));
      const ang = Math.atan2(q.y - p.y, q.x - p.x), len = Math.hypot(q.x - p.x, q.y - p.y);
      const x1 = p.x + Math.cos(ang) * 24, y1 = p.y + Math.sin(ang) * 24, x2 = p.x + Math.cos(ang) * (len - 24), y2 = p.y + Math.sin(ang) * (len - 24);
      g.lineStyle(3, 0x6f8fa0, 0.85).beginPath().moveTo(x1, y1).lineTo(x2, y2).strokePath();
      g.fillStyle(0x9fc5c0, 1).fillTriangle(x2, y2, x2 - Math.cos(ang - 0.45) * 16, y2 - Math.sin(ang - 0.45) * 16, x2 - Math.cos(ang + 0.45) * 16, y2 - Math.sin(ang + 0.45) * 16);
    }
    for (let i = 1; i < weg.length; i++) { const p = pos(finde(weg[i - 1])), q = pos(finde(weg[i])); g.lineStyle(6, CONFIG.farben.messingHell, 1).beginPath().moveTo(p.x, p.y).lineTo(q.x, q.y).strokePath(); }
    for (const n of knoten) {
      const p = pos(n);
      g.fillStyle(n.id === ziel ? CONFIG.farben.messing : n.id === start ? 0x7fa7a3 : 0x2f3a40, 1).fillCircle(p.x, p.y, 22);
      g.lineStyle(n.id === tippKnoten ? 5 : 2, n.id === tippKnoten ? 0x9fd36b : 0xefe2c4, 1).strokeCircle(p.x, p.y, 22);
      if (n.id === aktuell) g.fillStyle(k.farbe, 1).fillCircle(p.x, p.y, 11);
    }
  };

  knoten.forEach((n) => {
    const p = pos(n);
    s.add.circle(p.x, p.y, 30, 0x000000, 0.001).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (fertig) return;
      tippKnoten = null;
      if (n.id === start && aktuell !== start) { aktuell = start; weg = [start]; male(); k.status('Zurück am Start.'); return; }
      if (n.id === aktuell) return;
      if (!erlaubt(aktuell, n.id)) {
        Sound.fehler(); k.fehler();
        k.status(rueck ? 'Hier fließt die Strömung nicht. Denk dran: Die Karte ist rückwärts gezeichnet, fahre GEGEN die Pfeile.' : 'Gegen die Strömung geht es nicht. Folge den Pfeilen.');
        return;
      }
      aktuell = n.id; weg.push(n.id);
      Sound.ton(330 + weg.length * 60, 0.1, 'triangle', 0.06);
      male();
      if (n.id === ziel) { fertig = true; k.geloest(); }
    });
  });
  void labels;
  male();
  k.status(rueck ? 'Die Karte ist rückwärts gezeichnet: fahre GEGEN die Pfeile von Start (blau) zum Ziel (gold). Tippe Knoten an.' : 'Folge den Pfeilen von Start (blau) zum Ziel (gold). Tippe Knoten an.');
  return {
    tipp() {
      const vor = new Map<string, string | null>([[aktuell, null]]);
      const q = [aktuell];
      while (q.length) { const a = q.shift()!; for (const n of knoten) if (!vor.has(n.id) && erlaubt(a, n.id)) { vor.set(n.id, a); q.push(n.id); } }
      if (!vor.has(ziel)) return 'Von hier geht es nicht weiter. Tippe den Start an, um neu zu beginnen.';
      let c = ziel; while (vor.get(c) !== aktuell && vor.get(c)) c = vor.get(c)!;
      tippKnoten = c; male();
      return 'Der grün umrandete Knoten ist der nächste auf dem richtigen Weg.';
    }
  };
};
