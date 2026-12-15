import Phaser from 'phaser';
import { CONFIG } from '../core/config';
import { Assets } from '../core/Assets';
import { EpisodeLoader } from '../core/EpisodeLoader';
import { Entitlements } from '../core/Entitlements';
import { Sound } from '../core/Sound';
import type { Episode, KatalogEintrag } from '../core/types';
import { zeigeShop } from '../ui/Overlay';
import { fs, knopf, rahmen, textStil } from '../ui/widgets';

const F = CONFIG.farben;

interface ResultDaten {
  ep: Episode;
  eintrag: KatalogEintrag;
  sterne: number;
  cliff: string;
  stats: { hinweise: number; fehler: number; boni: string[] };
}

export class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  async create(d: ResultDaten) {
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.fadeIn(500);
    Assets.hintergrund(this, 'deck').setAlpha(0.45);
    const bw = Math.min(W * 0.9, 820), bh = H * 0.86;
    rahmen(this, W / 2 - bw / 2, H * 0.07, bw, bh);

    this.add.text(W / 2, H * 0.07 + 26, `EPISODE ${d.ep.nummer ?? ''} ABGESCHLOSSEN`, textStil(this, 0.03, F.messing, { fontStyle: 'bold', letterSpacing: 3 } as Phaser.Types.GameObjects.Text.TextStyle)).setOrigin(0.5, 0);
    this.add.text(W / 2, H * 0.07 + 26 + fs(this, 0.05), d.ep.titel, textStil(this, 0.05, F.pergament, { fontStyle: 'bold', align: 'center', wordWrap: { width: bw - 40 } })).setOrigin(0.5, 0);

    // Sterne nacheinander einblenden
    const sy = H * 0.3;
    for (let i = 0; i < 3; i++) {
      const voll = i < d.sterne;
      const s = this.add.text(W / 2 + (i - 1) * fs(this, 0.12), sy, '★', textStil(this, 0.1, voll ? F.messingHell : 0x3b3a35)).setOrigin(0.5).setScale(0);
      this.tweens.add({ targets: s, scale: 1, delay: 300 + i * 350, duration: 400, ease: 'Back.out', onStart: () => voll && Sound.ton(600 + i * 200, 0.3, 'triangle', 0.08) });
    }
    const boni = d.stats.boni.map((b) => d.ep.boni?.[b]?.titel ?? b).join(', ');
    this.add.text(W / 2, sy + fs(this, 0.09), `Tipps genutzt: ${d.stats.hinweise}   ·   Fehlversuche: ${d.stats.fehler}${boni ? `   ·   Bonus: ${boni}` : ''}`,
      textStil(this, 0.024, F.pergament, { align: 'center', wordWrap: { width: bw - 40 } })).setOrigin(0.5, 0);

    // Cliffhanger
    const ct = this.add.text(W / 2, H * 0.5, '', textStil(this, 0.034, 0xb9c7d2, { fontStyle: 'italic', align: 'center', wordWrap: { width: bw - 80 }, lineSpacing: 8 })).setOrigin(0.5, 0);
    let n = 0;
    this.time.addEvent({ delay: 40, repeat: d.cliff.length - 1, startAt: -1500, callback: () => ct.setText(d.cliff.slice(0, ++n)) });

    // Nächste Episode?
    const kat = await EpisodeLoader.katalog();
    const naechste = kat.episoden.find((e) => e.id === d.ep.naechste) ?? kat.episoden[kat.episoden.findIndex((e) => e.id === d.eintrag.id) + 1];
    const by = H * 0.07 + bh - 60;
    knopf(this, W / 2 - bw * 0.22, by, 'Hauptmenü', () => this.scene.start('Menu'), { klein: true, breite: bw * 0.36, farbe: 0x8a7a5a });
    if (naechste) {
      const da = await EpisodeLoader.verfuegbar(naechste.datei);
      const gekauft = Entitlements.paketGekauft(kat, naechste);
      const label = !da ? `Episode ${naechste.nummer}: demnächst` : gekauft ? `Weiter: Episode ${naechste.nummer}` : (CONFIG.testBuild ? `Episode ${naechste.nummer}: kommt später` : 'Paket ansehen');
      const k = knopf(this, W / 2 + bw * 0.22, by, label, () => {
        if (!gekauft) return zeigeShop();
        this.scene.start('Episode', { eintrag: naechste, fortsetzen: false });
      }, { klein: true, breite: bw * 0.36 });
      if (!da) k.setAktiv(false);
    }
  }
}
