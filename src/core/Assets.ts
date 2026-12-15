import Phaser from 'phaser';
import { CONFIG } from './config';
import type { AssetConfig, Emotion } from './types';
import { hintergrundPlatzhalter, kleinteile, portraitPlatzhalter, spielfigurPlatzhalter } from '../art/Placeholders';

const EMOTIONEN: Emotion[] = ['neutral', 'froh', 'besorgt', 'entschlossen'];

let cfg: AssetConfig;

export const Assets = {
  get cfg() {
    return cfg;
  },

  portraitKey: (fig: string, emo: Emotion) => `portrait_${fig}_${emo}`,
  spriteKey: (fig: string) => `sprite_${fig}`,
  bgKey: (bg: string) => `bg_${bg}`,

  /** Im preload() der BootScene aufrufen: echte Bilddateien einreihen, wo Pfade gesetzt sind. */
  einreihen(scene: Phaser.Scene, config: AssetConfig) {
    cfg = config;
    for (const [id, f] of Object.entries(cfg.figuren)) {
      for (const emo of EMOTIONEN) {
        const pfad = f.portraets[emo];
        if (pfad) scene.load.image(this.portraitKey(id, emo), pfad);
      }
      if (f.spielfigur) scene.load.image(this.spriteKey(id), f.spielfigur);
    }
    for (const [id, pfad] of Object.entries(cfg.hintergruende)) if (pfad) scene.load.image(this.bgKey(id), pfad);
  },

  /** Nach dem Laden: alles Fehlende (null-Pfad oder Ladefehler) durch Platzhalter ersetzen. */
  platzhalterErzeugen(scene: Phaser.Scene) {
    for (const [id, f] of Object.entries(cfg.figuren)) {
      for (const emo of EMOTIONEN) {
        const key = this.portraitKey(id, emo);
        if (!scene.textures.exists(key)) {
          // Fehlt eine Variante, aber neutral existiert als echtes Bild, wird neutral wiederverwendet (siehe portrait()).
          portraitPlatzhalter(scene, key, id, emo, f.farbe);
        }
      }
      if (!scene.textures.exists(this.spriteKey(id))) spielfigurPlatzhalter(scene, this.spriteKey(id), id, f.farbe);
    }
    for (const id of new Set([...Object.keys(cfg.hintergruende), 'deck', 'halle', 'turmspitze', 'menue'])) {
      if (!scene.textures.exists(this.bgKey(id))) hintergrundPlatzhalter(scene, this.bgKey(id), id);
    }
    kleinteile(scene);
  },

  /** "Konsul Dunmore (Funk)" -> "dunmore". Unbekannte Sprecher -> null (kein Porträt). */
  figurFuerSprecher(sprecher: string): string | null {
    const basis = sprecher.replace(/\(.*?\)/g, '').trim();
    const alias = cfg.sprecher_alias;
    if (alias[basis]) return alias[basis];
    const treffer = Object.keys(alias).find((k) => basis.startsWith(k) || basis.endsWith(k));
    if (treffer) return alias[treffer];
    const id = basis.toLowerCase();
    return cfg.figuren[id] ? id : null;
  },

  farbe(fig: string | null): number {
    const f = fig ? cfg.figuren[fig]?.farbe : undefined;
    return f ? parseInt(f.slice(1), 16) : CONFIG.farben.pergament;
  },

  name(fig: string) {
    return cfg.figuren[fig]?.name ?? fig;
  },

  hintergrund(scene: Phaser.Scene, bg: string | undefined) {
    const key = this.bgKey(bg ?? 'deck');
    const img = scene.add.image(scene.scale.width / 2, scene.scale.height / 2, scene.textures.exists(key) ? key : this.bgKey('deck'));
    const s = Math.max(scene.scale.width / img.width, scene.scale.height / img.height);
    img.setScale(s);
    return img;
  }
};
