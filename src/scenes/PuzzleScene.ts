import Phaser from 'phaser';
import { CONFIG } from '../core/config';
import { Assets } from '../core/Assets';
import { Sound } from '../core/Sound';
import type { Raetsel } from '../core/types';
import { PUZZLES } from '../puzzles/registry';
import type { PuzzleInstanz } from '../puzzles/types';
import { fs, isPortrait, knopf, rahmen, textStil } from '../ui/widgets';

const F = CONFIG.farben;

export interface PuzzleErgebnis {
  geloest: boolean;
  hinweise: number;
  fehler: number;
}

/** Overlay-Szene, die einen Rätseltyp aus der Registry startet. */
export class PuzzleScene extends Phaser.Scene {
  constructor() {
    super('Puzzle');
  }

  create(data: { raetsel: Raetsel; onFertig: (e: PuzzleErgebnis) => void }) {
    const W = this.scale.width, H = this.scale.height;
    const r = data.raetsel;
    const fig = Assets.figurFuerSprecher(r.figur);
    const farbe = Assets.farbe(fig);
    let hinweise = 0, fehler = 0, beendet = false;

    this.add.rectangle(0, 0, W, H, 0x000000, 0.75).setOrigin(0).setInteractive();
    const m = W * 0.03;
    rahmen(this, m, m, W - 2 * m, H - 2 * m, 0.97);

    // Kopf: Porträt + Titel + Aufgabentext
    const pg = isPortrait(this) ? 130 : 110;
    if (fig) {
      const p = this.add.image(m + 20 + pg * 0.4, m + 16, Assets.portraitKey(fig, 'entschlossen')).setOrigin(0.5, 0);
      p.setScale(pg / p.height);
    }
    const tx = m + 40 + pg * 0.8;
    this.add.text(tx, m + 18, `${r.titel ?? 'Rätsel'} · ${r.figur}`, textStil(this, 0.034, farbe, { fontStyle: 'bold' }));
    this.add.text(tx, m + 18 + fs(this, 0.05), r.hinweis, textStil(this, 0.026, F.pergament, { wordWrap: { width: W - tx - m - 20 } }));

    const status = this.add.text(W / 2, H - m - 96, '', textStil(this, 0.022, F.messingHell, { align: 'center', wordWrap: { width: W - 4 * m } })).setOrigin(0.5, 1);
    const tippText = this.add.text(W / 2, H - m - 96 - fs(this, 0.045), '', textStil(this, 0.022, 0x9fd36b, { align: 'center', fontStyle: 'italic', wordWrap: { width: W - 4 * m } })).setOrigin(0.5, 1);

    const bereich = new Phaser.Geom.Rectangle(m + 30, m + pg + 40, W - 2 * m - 60, H - 2 * m - pg - 40 - 150);

    const beenden = (geloest: boolean) => {
      if (beendet) return;
      beendet = true;
      const fertig = () => {
        this.scene.stop();
        data.onFertig({ geloest, hinweise, fehler });
      };
      if (geloest) {
        const t = this.add.text(W / 2, H / 2, 'GELÖST', textStil(this, 0.09, F.messingHell, { fontStyle: 'bold', stroke: '#0d1418', strokeThickness: 8 })).setOrigin(0.5).setScale(0.3);
        this.tweens.add({ targets: t, scale: 1, duration: 450, ease: 'Back.out' });
        this.time.delayedCall(1200, fertig);
      } else fertig();
    };

    // Test-Hilfe im Dev-Modus: window.__loese() löst das offene Rätsel
    if (import.meta.env.DEV) (window as unknown as { __loese: () => void }).__loese = () => beenden(true);

    const fabrik = PUZZLES[r.typ];
    let instanz: PuzzleInstanz | null = null;
    if (fabrik) {
      instanz = fabrik({
        scene: this,
        bereich,
        parameter: r.parameter ?? {},
        farbe,
        fehler: () => { fehler++; this.cameras.main.shake(120, 0.004); },
        geloest: () => beenden(true),
        status: (t) => status.setText(t)
      });
    } else {
      console.warn(`[Rätsel] Unbekannter Typ "${r.typ}" – wird als erzählte Aufgabe behandelt.`);
      status.setText('Die Crew löst diese Aufgabe gemeinsam.');
      this.time.delayedCall(800, () => knopf(this, W / 2, bereich.centerY, 'Weiter', () => beenden(true)));
    }

    const by = H - m - 46;
    knopf(this, W / 2 - 130, by, 'Tipp (−1 ★)', () => {
      if (!instanz || beendet) return;
      hinweise++;
      Sound.ton(880, 0.2, 'sine', 0.06);
      tippText.setText(instanz.tipp());
    }, { klein: true, breite: 200 });
    knopf(this, W / 2 + 130, by, 'Zurück', () => beenden(false), { klein: true, breite: 200, farbe: 0x8a7a5a });
  }
}
