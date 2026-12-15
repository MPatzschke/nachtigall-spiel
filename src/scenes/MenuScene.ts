import Phaser from 'phaser';
import { CONFIG } from '../core/config';
import { Assets } from '../core/Assets';
import { EpisodeLoader } from '../core/EpisodeLoader';
import { Entitlements } from '../core/Entitlements';
import { SaveManager } from '../core/SaveManager';
import { SCHIFFSFARBEN } from '../core/Products';
import type { Katalog, KatalogEintrag } from '../core/types';
import { frage, zeigeEinstellungen, zeigeShop } from '../ui/Overlay';
import { fs, isPortrait, knopf, meldung, sterneText, textStil } from '../ui/widgets';

const F = CONFIG.farben;

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  async create() {
    const W = this.scale.width, H = this.scale.height;
    const hoch = isPortrait(this);
    this.cameras.main.fadeIn(600);
    Assets.hintergrund(this, 'menue');

    // Titel
    const tx = hoch ? W / 2 : W * 0.25;
    const ty = hoch ? H * 0.06 : H * 0.12;
    this.add.text(tx, ty, 'NACHTIGALL', textStil(this, hoch ? 0.085 : 0.1, F.messingHell, {
      fontStyle: 'bold', letterSpacing: 8, stroke: '#2a1d0f', strokeThickness: 6, shadow: { offsetX: 0, offsetY: 4, color: '#000', blur: 12, fill: true }
    } as Phaser.Types.GameObjects.Text.TextStyle)).setOrigin(0.5, 0);
    this.add.text(tx, ty + fs(this, hoch ? 0.1 : 0.12), 'Die Lichter des Treibgürtels', textStil(this, 0.036, F.pergament, { fontStyle: 'italic' })).setOrigin(0.5, 0);

    this.schiff(tx, hoch ? H * 0.3 : H * 0.55, hoch ? 1.1 : 1.2);

    if (Entitlements.besitzt('unterstuetzer')) {
      this.add.text(tx, hoch ? H * 0.38 : H * 0.72, '⚑ Unterstützer:in – danke!', textStil(this, 0.022, F.messing)).setOrigin(0.5);
    }

    // Episodenliste
    const kat = await EpisodeLoader.katalog();
    const verf = await Promise.all(kat.episoden.map((e) => EpisodeLoader.verfuegbar(e.datei)));
    const spalten = hoch ? 3 : 4;
    const gx = hoch ? W * 0.04 : W * 0.5, gw = hoch ? W * 0.92 : W * 0.47;
    const gy = hoch ? H * 0.42 : H * 0.1, gh = hoch ? H * 0.46 : H * 0.72;
    const zeilen = Math.ceil(kat.episoden.length / spalten);
    const cw = gw / spalten, ch = gh / zeilen;
    kat.episoden.forEach((e, i) => this.karte(kat, e, verf[i], gx + (i % spalten) * cw, gy + Math.floor(i / spalten) * ch, cw - 10, ch - 10));

    // Fußleiste
    const fy = H - (hoch ? 120 : 52);
    const knoepfe: [string, () => void][] = [
      CONFIG.testBuild
        ? ['Feedback', () => { if (!window.open(CONFIG.feedbackUrl, '_blank', 'noopener')) location.href = CONFIG.feedbackUrl; }]
        : ['Laden', () => zeigeShop(() => this.scene.restart())],
      ['Einstellungen', () => zeigeEinstellungen(() => this.scene.restart())]
    ];
    knoepfe.forEach(([t, f], i) => knopf(this, W / 2 + (i - 0.5) * (hoch ? 260 : 240), fy, t, f, { klein: true, breite: hoch ? 240 : 220 }));
    const links: [string, string][] = [['Impressum', 'legal/impressum.html'], ['Datenschutz', 'legal/datenschutz.html'], ['AGB', 'legal/agb.html'], ['Widerruf', 'legal/widerruf.html'], ['Credits', 'legal/credits.html']];
    const ly = H - (hoch ? 44 : 16);
    const lw = W / (links.length + 1);
    links.forEach(([t, url], i) => {
      this.add.text(lw * (i + 1), ly, t, textStil(this, 0.02, F.pergament, { fontStyle: 'italic' })).setOrigin(0.5, 1).setAlpha(0.8)
        .setInteractive({ useHandCursor: true }).on('pointerup', () => { if (!window.open(url, '_blank', 'noopener')) location.href = url; });
    });
    if (CONFIG.testBuild) {
      this.add.text(W - 12, 12, 'TESTVERSION · alle 12 Folgen spielbar · Stand wird lokal im Browser gespeichert', textStil(this, 0.018, F.messingHell, {
        backgroundColor: 'rgba(13,20,24,0.8)', padding: { x: 8, y: 4 }, align: 'right', wordWrap: { width: W * 0.6 }
      })).setOrigin(1, 0);
    }
    this.add.text(12, 12, 'Empfohlen ab 8 Jahren', textStil(this, 0.018, F.pergament, { backgroundColor: 'rgba(13,20,24,0.7)', padding: { x: 8, y: 4 } })).setAlpha(0.8);
  }

  private karte(kat: Katalog, e: KatalogEintrag, verfuegbar: boolean, x: number, y: number, w: number, h: number) {
    const fort = SaveManager.lese(e.id);
    const gekauft = Entitlements.paketGekauft(kat, e);
    const frei = Entitlements.vorgaengerFertig(kat, e);
    const spielbar = verfuegbar && gekauft && frei;

    const g = this.add.graphics();
    g.fillStyle(spielbar ? F.tinte : 0x111618, spielbar ? 0.92 : 0.8).fillRoundedRect(x, y, w, h, 8);
    g.lineStyle(2, fort.abgeschlossen ? F.messingHell : spielbar ? F.messing : 0x3a3a36, 1).strokeRoundedRect(x, y, w, h, 8);

    this.add.text(x + 10, y + 6, String(e.nummer).padStart(2, '0'), textStil(this, 0.04, spielbar ? F.messing : 0x5a5850, { fontStyle: 'bold' }));
    this.add.text(x + 10, y + 6 + fs(this, 0.048), e.titel, textStil(this, 0.021, spielbar ? F.pergament : 0x77756d, { wordWrap: { width: w - 20 }, fontStyle: 'bold' }));
    let status = '';
    if (!verfuegbar) status = 'in Arbeit';
    else if (!gekauft) status = CONFIG.testBuild ? 'kommt später' : `🔒 ${kat.pakete[e.paket]?.titel.split(':')[0] ?? 'Paket'}`;
    else if (!frei) status = `nach Folge ${e.nummer - 1}`;
    else if (fort.abgeschlossen) status = sterneText(fort.sterne);
    else if (fort.szene) status = '▶ weiterspielen';
    else status = e.paket === 'gratis' ? 'gratis · neu' : 'neu';
    this.add.text(x + 10, y + h - 8, status, textStil(this, 0.02, fort.abgeschlossen ? F.messingHell : 0xa9a395)).setOrigin(0, 1);

    const z = this.add.zone(x, y, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
    z.on('pointerup', async () => {
      if (!verfuegbar) return meldung(this, `„${e.titel}“ (${e.spielprinzip}) ist noch in Arbeit.`);
      if (!gekauft) return zeigeShop(() => this.scene.restart());
      if (!frei) return meldung(this, `Schließe zuerst Episode ${e.nummer - 1} ab.`);
      let fortsetzen = false;
      if (fort.szene) fortsetzen = (await frage(`„${e.titel}“`, 'Möchtest du dort weitermachen, wo du aufgehört hast?', 'Weiterspielen', 'Neu beginnen')) ?? false;
      this.cameras.main.fadeOut(400);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Episode', { eintrag: e, fortsetzen }));
    });
  }

  /** Die Nachtigall: Segelschiff zwischen den Sternen (Farbe = Kosmetik). */
  private schiff(x: number, y: number, s: number) {
    const farbe = SCHIFFSFARBEN[SaveManager.data.kosmetik.schiffsfarbe] ?? SCHIFFSFARBEN.messing;
    const g = this.add.graphics({ x, y });
    // Lichtschweif
    g.fillStyle(F.messingHell, 0.08);
    g.fillTriangle(-220 * s, 10 * s, -60 * s, -6 * s, -60 * s, 26 * s);
    // Rumpf
    g.fillStyle(farbe.rumpf, 1);
    g.beginPath();
    g.moveTo(-90 * s, 0);
    g.lineTo(100 * s, 0);
    g.lineTo(70 * s, 34 * s);
    g.lineTo(-70 * s, 34 * s);
    g.closePath();
    g.fillPath();
    g.lineStyle(2, F.messing, 1).strokePath();
    for (let i = -3; i <= 3; i++) g.fillStyle(F.messingHell, 0.9).fillCircle(i * 20 * s, 16 * s, 3 * s);
    // Masten und Segel
    g.lineStyle(4 * s, 0x2a1d0f, 1);
    for (const mx of [-30, 30]) {
      g.beginPath(); g.moveTo(mx * s, 0); g.lineTo(mx * s, -130 * s); g.strokePath();
      g.fillStyle(farbe.segel, 0.95);
      g.fillTriangle(mx * s + 4, -120 * s, mx * s + 4, -20 * s, mx * s + 62 * s, -24 * s);
      g.fillTriangle(mx * s - 4, -110 * s, mx * s - 4, -30 * s, mx * s - 44 * s, -32 * s);
    }
    // Laterne am Bug
    const l = this.add.image(x + 100 * s, y - 8 * s, 'funke').setScale(1.4).setBlendMode('ADD');
    this.tweens.add({ targets: l, alpha: 0.5, yoyo: true, repeat: -1, duration: 900 });
    this.tweens.add({ targets: [g, l], y: '-=10', yoyo: true, repeat: -1, duration: 2400, ease: 'Sine.inOut' });
  }
}
