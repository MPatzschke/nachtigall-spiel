import Phaser from 'phaser';
import { CONFIG, hex } from '../core/config';
import { Sound } from '../core/Sound';

const F = CONFIG.farben;

export const isPortrait = (s: Phaser.Scene) => s.scale.height > s.scale.width;
/** Basis-Schriftgröße relativ zur kürzeren Kante. */
export const fs = (s: Phaser.Scene, f: number) => Math.round(Math.min(s.scale.width, s.scale.height) * f * (isPortrait(s) ? 1.3 : 1));

export function textStil(s: Phaser.Scene, groesse: number, farbe = F.pergament, extra: Phaser.Types.GameObjects.Text.TextStyle = {}) {
  return {
    fontFamily: CONFIG.fonts.serif,
    fontSize: `${fs(s, groesse)}px`,
    color: hex(farbe),
    ...extra
  } as Phaser.Types.GameObjects.Text.TextStyle;
}

/** Art-déco-Rahmen: dunkle Tafel mit Messingkante und Eckornamenten. */
export function rahmen(s: Phaser.Scene, x: number, y: number, w: number, h: number, alpha = 0.92) {
  const g = s.add.graphics();
  g.fillStyle(F.tinte, alpha);
  g.fillRoundedRect(x, y, w, h, 10);
  g.lineStyle(2, F.messing, 0.9);
  g.strokeRoundedRect(x, y, w, h, 10);
  g.lineStyle(1, F.messing, 0.45);
  g.strokeRoundedRect(x + 6, y + 6, w - 12, h - 12, 6);
  const e = 14;
  g.lineStyle(2, F.messingHell, 0.8);
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    g.beginPath();
    g.moveTo(cx + dx * 4, cy + dy * (e + 4));
    g.lineTo(cx + dx * 4, cy + dy * 4);
    g.lineTo(cx + dx * (e + 4), cy + dy * 4);
    g.strokePath();
  }
  return g;
}

export interface Knopf extends Phaser.GameObjects.Container {
  setAktiv(a: boolean): this;
  setBeschriftung(t: string): this;
}

/** Messing-Knopf, groß genug für Finger (min. 44 px). */
export function knopf(s: Phaser.Scene, x: number, y: number, text: string, onClick: () => void, opts: { breite?: number; klein?: boolean; farbe?: number } = {}): Knopf {
  const t = s.add.text(0, 0, text, textStil(s, opts.klein ? 0.026 : 0.032, F.nacht, { fontStyle: 'bold', align: 'center' })).setOrigin(0.5);
  const w = Math.max(opts.breite ?? t.width + fs(s, 0.06), 88);
  const h = Math.max(t.height + fs(s, 0.03), 46);
  const g = s.add.graphics();
  let aktiv = true;
  const male = (hover: boolean) => {
    g.clear();
    g.fillStyle(aktiv ? (hover ? F.messingHell : opts.farbe ?? F.messing) : 0x5d5a50, 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, h / 2);
    g.lineStyle(2, 0x2a1d0f, 0.8);
    g.strokeRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, h / 2 - 3);
  };
  male(false);
  const c = s.add.container(x, y, [g, t]) as Knopf;
  c.setSize(w, h).setInteractive({ useHandCursor: true });
  c.on('pointerover', () => male(true));
  c.on('pointerout', () => male(false));
  c.on('pointerup', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
    ev?.stopPropagation?.();
    if (!aktiv) return;
    Sound.klick();
    onClick();
  });
  c.setAktiv = (a: boolean) => { aktiv = a; male(false); t.setAlpha(a ? 1 : 0.6); return c; };
  c.setBeschriftung = (txt: string) => { t.setText(txt); return c; };
  return c;
}

export function sterneText(n: number, max = 3) {
  return '★'.repeat(n) + '☆'.repeat(Math.max(0, max - n));
}

/** Kurze Einblendung (Toast) in der Bildmitte oben. */
export function meldung(s: Phaser.Scene, text: string, dauer = 2200) {
  const t = s.add.text(s.scale.width / 2, s.scale.height * 0.46, text, textStil(s, 0.03, F.messingHell, {
    backgroundColor: 'rgba(13,20,24,0.9)', padding: { x: 16, y: 10 }, align: 'center', wordWrap: { width: s.scale.width * 0.8 }
  })).setOrigin(0.5).setDepth(1000).setAlpha(0);
  s.tweens.add({ targets: t, alpha: 1, y: t.y + 8, duration: 250, yoyo: true, hold: dauer, onComplete: () => t.destroy() });
}
