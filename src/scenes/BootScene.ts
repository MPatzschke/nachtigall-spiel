import Phaser from 'phaser';
import { CONFIG } from '../core/config';
import { Assets } from '../core/Assets';
import { SaveManager } from '../core/SaveManager';
import { Entitlements } from '../core/Entitlements';
import type { AssetConfig } from '../core/types';
import { textStil } from '../ui/widgets';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    const t = this.add.text(this.scale.width / 2, this.scale.height / 2, 'Die Lichter werden entzündet …', textStil(this, 0.03, CONFIG.farben.messing)).setOrigin(0.5);
    this.load.on('progress', (p: number) => t.setAlpha(0.4 + p * 0.6));
    this.load.json('assetcfg', CONFIG.assetConfig);
    // Fehlende Bilddateien sind kein Fehler: dann greift der Platzhalter.
    this.load.on('loaderror', (f: Phaser.Loader.File) => console.info('[Assets] nicht gefunden, nutze Platzhalter:', f.src));
  }

  create() {
    const cfg = this.cache.json.get('assetcfg') as AssetConfig;
    Assets.einreihen(this, cfg);
    this.load.once('complete', async () => {
      Assets.platzhalterErzeugen(this);
      await Promise.all([SaveManager.synchronisieren(), Entitlements.aktualisieren()]);
      this.scene.start('Menu');
    });
    this.load.start();
  }
}
