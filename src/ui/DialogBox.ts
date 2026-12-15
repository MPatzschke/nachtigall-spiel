import Phaser from 'phaser';
import { CONFIG } from '../core/config';
import { Assets } from '../core/Assets';
import { SaveManager } from '../core/SaveManager';
import type { Zeile } from '../core/types';
import { fs, isPortrait, rahmen, textStil } from './widgets';

const F = CONFIG.farben;

/**
 * Dialogfeld mit Porträt, Name und Schreibmaschinen-Text.
 * Tippen: Text sofort fertig, nochmal tippen: nächste Zeile.
 */
export class DialogBox {
  private c: Phaser.GameObjects.Container;
  private portrait: Phaser.GameObjects.Image;
  private name: Phaser.GameObjects.Text;
  private text: Phaser.GameObjects.Text;
  private weiter: Phaser.GameObjects.Text;
  private zeilen: Zeile[] = [];
  private i = 0;
  private fertig: () => void = () => {};
  private tippt?: Phaser.Time.TimerEvent;
  private voll = '';
  private zone: Phaser.GameObjects.Zone;

  constructor(private s: Phaser.Scene) {
    const W = s.scale.width, H = s.scale.height;
    const hoch = isPortrait(s);
    const bh = hoch ? H * 0.3 : H * 0.32;
    const bx = W * 0.03, by = H - bh - H * 0.03, bw = W * 0.94;
    const pw = hoch ? bw * 0.3 : bh * 0.9;

    const g = rahmen(s, bx, by, bw, bh, 0.94);
    this.portrait = s.add.image(bx + 12 + pw / 2, by + bh - 10, Assets.portraitKey('ilka', 'neutral')).setOrigin(0.5, 1);
    this.portrait.setScale(Math.min((bh * (hoch ? 0.9 : 1.15)) / this.portrait.height, (pw - 8) / this.portrait.width));
    this.name = s.add.text(bx + pw + 36, by + 16, '', textStil(s, 0.03, F.messing, { fontStyle: 'bold' }));
    this.text = s.add.text(bx + pw + 36, by + 16 + fs(s, 0.05), '', textStil(s, hoch ? 0.036 : 0.033, F.pergament, {
      wordWrap: { width: bw - pw - 64, useAdvancedWrap: true }, lineSpacing: 6
    }));
    this.weiter = s.add.text(bx + bw - 22, by + bh - 14, '▼ tippen', textStil(s, 0.022, F.messing)).setOrigin(1, 1);
    s.tweens.add({ targets: this.weiter, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 });

    // Ganze Fläche ist tippbar (auch außerhalb des Kastens)
    this.zone = s.add.zone(0, 0, W, H).setOrigin(0).setInteractive();
    this.zone.on('pointerup', () => this.tippen());
    this.c = s.add.container(0, 0, [g, this.portrait, this.name, this.text, this.weiter]).setDepth(500);
    this.zone.setDepth(499);
    this.verbergen();
  }

  zeige(zeilen: Zeile[], fertig: () => void) {
    if (!zeilen.length) return fertig();
    this.zeilen = zeilen;
    this.i = 0;
    this.fertig = fertig;
    this.c.setVisible(true);
    this.zone.setVisible(true).setInteractive();
    this.zeileAnzeigen();
  }

  get aktiv() {
    return this.c.visible;
  }

  private zeileAnzeigen() {
    const z = this.zeilen[this.i];
    const fig = Assets.figurFuerSprecher(z.sprecher);
    const istStille = fig === 'stille';
    const emo = z.emotion ?? 'neutral';
    const key = fig ? Assets.portraitKey(fig, emo) : null;
    if (key && this.s.textures.exists(key)) {
      this.portrait.setTexture(key).setVisible(true);
    } else if (fig && this.s.textures.exists(Assets.portraitKey(fig, 'neutral'))) {
      this.portrait.setTexture(Assets.portraitKey(fig, 'neutral')).setVisible(true);
    } else {
      this.portrait.setVisible(false);
    }
    this.name.setText(istStille ? '· · ·' : z.sprecher).setColor('#' + Assets.farbe(fig).toString(16).padStart(6, '0'));
    // Die Stille spricht nur klein geschrieben und kursiv
    this.voll = istStille ? z.text.toLowerCase() : z.text;
    this.text.setFontStyle(istStille ? 'italic' : 'normal').setColor(istStille ? '#9aa6b2' : '#efe2c4');
    this.text.setText('');
    this.weiter.setVisible(false);
    let n = 0;
    const tempo = 22 / SaveManager.data.einstellungen.textTempo;
    this.tippt?.remove();
    this.tippt = this.s.time.addEvent({
      delay: tempo,
      repeat: this.voll.length - 1,
      callback: () => {
        n++;
        this.text.setText(this.voll.slice(0, n));
        if (n >= this.voll.length) this.weiter.setVisible(true);
      }
    });
    if (istStille) this.s.cameras.main.shake(400, 0.003);
  }

  private tippen() {
    if (!this.c.visible) return;
    if (this.text.text.length < this.voll.length) {
      this.tippt?.remove();
      this.text.setText(this.voll);
      this.weiter.setVisible(true);
      return;
    }
    this.i++;
    if (this.i < this.zeilen.length) this.zeileAnzeigen();
    else {
      this.verbergen();
      this.fertig();
    }
  }

  verbergen() {
    this.c.setVisible(false);
    this.zone.setVisible(false).disableInteractive();
  }
}
