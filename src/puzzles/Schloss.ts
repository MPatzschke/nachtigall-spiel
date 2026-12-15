import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { textStil } from '../ui/widgets';
import { param, type PuzzleFabrik } from './types';

/** Kombinationsschloss: Hinweise lesen, Ringe antippen (schalten weiter), richtige Symbole einstellen. */
export const schloss: PuzzleFabrik = (k) => {
  const raeder = param<string[][]>(k, 'raeder', [['A', 'B']]);
  const loesung = param<number[]>(k, 'loesung', [0]);
  const hinweise = param<string[]>(k, 'hinweise', []);
  const { scene: s, bereich: b } = k;
  const stand = raeder.map(() => 0);
  let fertig = false;
  s.add.text(b.centerX, b.y, hinweise.map((h) => '• ' + h).join('\n'), textStil(s, 0.023, CONFIG.farben.pergament, { wordWrap: { width: b.width * 0.94 }, lineSpacing: 6 })).setOrigin(0.5, 0).setX(b.centerX);
  const g = s.add.graphics();
  const w = Math.min(120, b.width / (raeder.length + 0.5)), y0 = b.bottom - 150;
  const texte = raeder.map((r, i) => s.add.text(b.centerX + (i - (raeder.length - 1) / 2) * (w + 16), y0 + 60, r[0], textStil(s, 0.07, CONFIG.farben.messingHell, { fontStyle: 'bold' })).setOrigin(0.5));
  const male = () => {
    g.clear();
    raeder.forEach((r, i) => {
      const x = b.centerX + (i - (raeder.length - 1) / 2) * (w + 16);
      g.fillStyle(0x1f2a30, 1).fillRoundedRect(x - w / 2, y0, w, 120, 14).lineStyle(3, CONFIG.farben.messing, 1).strokeRoundedRect(x - w / 2, y0, w, 120, 14);
      texte[i].setText(r[stand[i]]);
    });
  };
  raeder.forEach((r, i) => {
    const x = b.centerX + (i - (raeder.length - 1) / 2) * (w + 16);
    s.add.rectangle(x, y0 + 60, w, 120, 0x000000, 0.001).setInteractive({ useHandCursor: true }).on('pointerup', () => {
      if (fertig) return;
      stand[i] = (stand[i] + 1) % r.length;
      Sound.ton(380 + stand[i] * 70, 0.08, 'triangle', 0.06);
      male();
      if (stand.every((v, j) => v === loesung[j])) { fertig = true; k.geloest(); }
    });
  });
  male();
  k.status('Tippe auf einen Ring, um das Symbol zu wechseln.');
  return {
    tipp() {
      const j = stand.findIndex((v, n) => v !== loesung[n]);
      if (j < 0) return 'Alles steht richtig.';
      stand[j] = loesung[j]; male();
      if (stand.every((v, n) => v === loesung[n])) { fertig = true; k.geloest(); }
      return `Ring ${j + 1} wurde für dich eingestellt.`;
    }
  };
};
