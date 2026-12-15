import Phaser from 'phaser';
import { CONFIG, hex } from '../core/config';
import { Assets } from '../core/Assets';
import { EpisodeLoader } from '../core/EpisodeLoader';
import { SaveManager, type EpisodenFortschritt } from '../core/SaveManager';
import { Sound } from '../core/Sound';
import type { CrewId, Episode, KatalogEintrag, Raetsel, Szene } from '../core/types';
import { DialogBox } from '../ui/DialogBox';
import { fs, isPortrait, knopf, meldung, rahmen, textStil } from '../ui/widgets';
import type { PuzzleErgebnis } from './PuzzleScene';

const F = CONFIG.farben;

export interface EpisodeStart {
  eintrag: KatalogEintrag;
  fortsetzen: boolean;
}

/**
 * Spielt eine Episode aus ihrem JSON ab:
 * Zeilen (Dialog) -> optional Erkundung mit Rätseln -> optional Wahl -> Folgeszene / Cliffhanger.
 */
export class EpisodeScene extends Phaser.Scene {
  private ep!: Episode;
  private eintrag!: KatalogEintrag;
  private fort!: EpisodenFortschritt;
  private szene!: Szene;
  private dialog!: DialogBox;
  private ebene!: Phaser.GameObjects.Container; // szenenspezifische Objekte
  private bg?: Phaser.GameObjects.Image;
  private aktiv: CrewId = 'ilka';
  private spieler?: Phaser.GameObjects.Image;
  private crewKnoepfe = new Map<CrewId, Phaser.GameObjects.Container>();
  private bodenY = 0;

  constructor() {
    super('Episode');
  }

  init(data: EpisodeStart) {
    // Beim Neustart (Gerätedrehung) Daten behalten
    if (data?.eintrag) this.eintrag = data.eintrag;
    if (data && data.fortsetzen === false) {
      SaveManager.starteEpisode(this.eintrag.id, false);
      data.fortsetzen = true; // Neustart der Szene (z. B. Drehung) darf den Fortschritt nicht löschen
    }
    this.aktiv = 'ilka';
    this.crewKnoepfe.clear();
  }

  async create() {
    this.cameras.main.fadeIn(400, 0, 0, 0);
    const ep = await EpisodeLoader.episode(this.eintrag.datei);
    if (!ep) {
      meldung(this, 'Diese Episode konnte nicht geladen werden.');
      this.time.delayedCall(1500, () => this.scene.start('Menu'));
      return;
    }
    this.ep = ep;
    this.fort = SaveManager.ep(ep.id);
    this.ebene = this.add.container(0, 0).setDepth(10);
    this.dialog = new DialogBox(this);
    this.bodenY = this.scale.height * (isPortrait(this) ? 0.62 : 0.6);

    // Menü-Knopf
    knopf(this, this.scale.width - 52, 36, '☰', () => this.pauseMenue(), { klein: true }).setDepth(900);

    const start = this.fort.szene ?? ep.start ?? ep.szenen[0].id;
    this.zeigeSzene(start);
  }

  // ------------------------------------------------------------------ Ablauf

  private zeigeSzene(id: string) {
    const sz = this.ep.szenen.find((s) => s.id === id);
    if (!sz) return this.ende();
    this.szene = sz;
    this.fort.szene = id;
    SaveManager.speichern();

    this.ebene.removeAll(true);
    this.spieler = undefined;
    this.crewKnoepfe.clear();
    this.bg?.destroy();
    this.bg = Assets.hintergrund(this, sz.hintergrund).setDepth(0);
    this.ortsBanner(sz.ort);

    const raetsel = sz.raetsel ?? [];
    const schonBegonnen = raetsel.some((r, i) => this.fort.geloest.includes(this.rid(r, i)));
    const zeilen = schonBegonnen ? [] : sz.zeilen;
    this.time.delayedCall(700, () => this.dialog.zeige(zeilen, () => (raetsel.length ? this.erkundung() : this.wahlOderWeiter())));
  }

  private wahlOderWeiter() {
    const sz = this.szene;
    if (sz.wahl?.length) return this.zeigeWahl();
    if (sz.folge) return this.uebergang(() => this.zeigeSzene(sz.folge!));
    if (sz.cliffhanger) return this.ende();
    // keine Folge definiert: nächste Szene in Dateireihenfolge
    const i = this.ep.szenen.indexOf(sz);
    if (i + 1 < this.ep.szenen.length) this.uebergang(() => this.zeigeSzene(this.ep.szenen[i + 1].id));
    else this.ende();
  }

  private uebergang(weiter: () => void) {
    this.cameras.main.fadeOut(350, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      weiter();
      this.cameras.main.fadeIn(350, 0, 0, 0);
    });
  }

  private zeigeWahl() {
    const W = this.scale.width, H = this.scale.height;
    const wahl = this.szene.wahl!;
    this.ebene.removeAll(true);
    this.spieler = undefined;
    this.crewKnoepfe.clear();
    const bw = Math.min(W * 0.86, 720);
    const hoehe = 100 + wahl.length * 80;
    const r = rahmen(this, W / 2 - bw / 2, H * 0.45 - hoehe / 2, bw, hoehe);
    const t = this.add.text(W / 2, H * 0.45 - hoehe / 2 + 22, 'Was tut die Crew?', textStil(this, 0.034, F.messing, { fontStyle: 'bold' })).setOrigin(0.5, 0);
    this.ebene.add([r, t]);
    wahl.forEach((w, i) => {
      const k = knopf(this, W / 2, H * 0.45 - hoehe / 2 + 100 + i * 80, w.text, () => {
        if (w.bonus && !this.fort.boni.includes(w.bonus)) {
          this.fort.boni.push(w.bonus);
          const b = this.ep.boni?.[w.bonus];
          if (b) meldung(this, `Bonus: ${b.titel}\n${b.text}`, 2600);
          Sound.erfolg();
        }
        SaveManager.speichern();
        this.time.delayedCall(w.bonus ? 1200 : 0, () => this.uebergang(() => this.zeigeSzene(w.folge)));
      }, { breite: bw * 0.88, klein: true });
      this.ebene.add(k);
    });
  }

  private ende() {
    const wert = this.ep.wertung ?? {};
    const erlass = this.fort.boni.reduce((s, b) => s + (this.ep.boni?.[b]?.erlass ?? 0), 0);
    const abzug = this.fort.hinweise * (wert.hinweis_kostet ?? 1) + Math.floor(this.fort.fehler / (wert.fehler_pro_punkt ?? 3)) - erlass;
    const sterne = Phaser.Math.Clamp(3 - Math.max(0, abzug), 1, 3);
    const stats = { hinweise: this.fort.hinweise, fehler: this.fort.fehler, boni: [...this.fort.boni] };
    SaveManager.schliesseAb(this.ep.id, sterne);
    const cliff = [...this.ep.szenen].reverse().find((s) => s.cliffhanger)?.cliffhanger ?? '';
    this.uebergang(() => this.scene.start('Result', { ep: this.ep, eintrag: this.eintrag, sterne, cliff, stats }));
  }

  // --------------------------------------------------------------- Erkundung

  private rid(r: Raetsel, i: number) {
    return r.id ?? `${this.szene.id}_${i}`;
  }

  private erkundung() {
    const W = this.scale.width, H = this.scale.height;
    const sz = this.szene;
    const raetsel = sz.raetsel ?? [];
    this.ebene.removeAll(true);

    if (sz.aufgabe) {
      const t = this.add.text(W / 2, isPortrait(this) ? 150 : 84, sz.aufgabe, textStil(this, 0.026, F.pergament, {
        align: 'center', backgroundColor: 'rgba(13,20,24,0.75)', padding: { x: 14, y: 8 }, wordWrap: { width: W * 0.7 }
      })).setOrigin(0.5, 0);
      this.ebene.add(t);
    }

    // Prismen-Zähler
    const mitPrisma = raetsel.filter((r) => r.belohnung === 'prisma');
    if (mitPrisma.length) {
      const n = mitPrisma.filter((r) => this.fort.geloest.includes(this.rid(r, raetsel.indexOf(r)))).length;
      const ic = this.add.image(36, isPortrait(this) ? 150 : 96, 'prisma').setScale(0.8);
      const tx = this.add.text(62, ic.y, `${n} / ${mitPrisma.length}`, textStil(this, 0.03, F.messingHell, { fontStyle: 'bold' })).setOrigin(0, 0.5);
      this.ebene.add([ic, tx]);
    }

    // Spielfigur
    this.spieler = this.add.image(W * 0.35, this.bodenY + H * 0.12, Assets.spriteKey(this.aktiv)).setOrigin(0.5, 1).setScale(H / 900 * 1.6);
    this.ebene.add(this.spieler);
    this.tweens.add({ targets: this.spieler, scaleY: this.spieler.scaleY * 1.015, yoyo: true, repeat: -1, duration: 1400 });

    // Boden antippen = laufen
    const boden = this.add.zone(0, H * 0.25, W, H * 0.75).setOrigin(0).setInteractive();
    boden.on('pointerup', (p: Phaser.Input.Pointer) => this.laufe(p.x));
    this.ebene.add(boden);

    // Hotspots
    raetsel.forEach((r, i) => this.hotspotRaetsel(r, i, i, raetsel.length));
    (sz.objekte ?? []).forEach((o, i) => {
      const [fx, fy] = o.pos ?? [0.15 + i * 0.25, 0.8];
      const { x, y } = this.platz(fx, fy);
      const c = this.add.circle(x, y, 22, F.teal, 0.6).setStrokeStyle(2, F.pergament, 0.8);
      const q = this.add.text(x, y, '?', textStil(this, 0.03, F.pergament, { fontStyle: 'bold' })).setOrigin(0.5);
      const l = this.add.text(x, y + 30, o.titel, textStil(this, 0.02, F.pergament)).setOrigin(0.5, 0);
      c.setInteractive({ useHandCursor: true }).on('pointerup', (_p: unknown, _x: unknown, _y: unknown, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        this.laufe(x, () => this.dialog.zeige(o.zeilen, () => {}));
      });
      this.ebene.add([c, q, l]);
    });

    this.crewLeiste();
    if (!this.fort.geloest.length) meldung(this, 'Tippe auf Orte, um sie zu untersuchen. Oben wechselst du die Figur.', 3200);
    this.pruefeFertig();
  }

  private platz(fx: number, fy: number) {
    const W = this.scale.width, H = this.scale.height;
    const oben = isPortrait(this) ? 0.24 : 0.22, unten = isPortrait(this) ? 0.66 : 0.75;
    return { x: W * (0.08 + fx * 0.84), y: H * (oben + fy * (unten - oben)) };
  }

  private hotspotRaetsel(r: Raetsel, i: number, n: number, gesamt: number) {
    const id = this.rid(r, i);
    const [fx, fy] = r.pos ?? [(n + 0.5) / gesamt, 0.5];
    const { x, y } = this.platz(fx, fy);
    const fig = Assets.figurFuerSprecher(r.figur);
    const farbe = Assets.farbe(fig);
    const geloest = this.fort.geloest.includes(id);
    const gesperrt = (r.voraussetzung ?? []).some((v) => !this.fort.geloest.includes(v));

    const glow = this.add.image(x, y, 'funke').setScale(geloest ? 2 : 3.2).setTint(farbe).setAlpha(geloest ? 0.3 : gesperrt ? 0.25 : 0.9).setBlendMode('ADD');
    const ring = this.add.circle(x, y, 30, 0x000000, 0.35).setStrokeStyle(3, farbe, gesperrt ? 0.4 : 1);
    const symbol = this.add.text(x, y, geloest ? '✓' : gesperrt ? '🔒' : '✦', textStil(this, 0.032, geloest ? F.pergament : farbe)).setOrigin(0.5);
    const label = this.add.text(x, y + 38, `${r.titel ?? r.typ}\n${geloest ? 'erledigt' : r.figur}`, textStil(this, 0.021, F.pergament, {
      align: 'center', backgroundColor: 'rgba(13,20,24,0.6)', padding: { x: 6, y: 3 }
    })).setOrigin(0.5, 0);
    if (!geloest && !gesperrt) this.tweens.add({ targets: glow, alpha: 0.4, yoyo: true, repeat: -1, duration: 900 });

    ring.setInteractive({ useHandCursor: true }).on('pointerup', (_p: unknown, _x: unknown, _y: unknown, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.laufe(x, () => this.interagiere(r, id, gesperrt, geloest, fig as CrewId | null));
    });
    this.ebene.add([glow, ring, symbol, label]);
  }

  private interagiere(r: Raetsel, id: string, gesperrt: boolean, geloest: boolean, fig: CrewId | null) {
    if (geloest) return meldung(this, 'Hier ist alles erledigt.');
    if (gesperrt) return meldung(this, r.gesperrt_text ?? 'Das geht noch nicht.');
    if (fig && fig !== this.aktiv) {
      const sprueche: Record<CrewId, string> = {
        ilka: 'Nicht meine Baustelle.',
        bosco: 'Hm. Da brummt nichts, was ich verstehe.',
        quirl: 'Schwarm ratlos.',
        odalys: 'Faszinierend! Aber nicht mein Fach.'
      };
      Sound.fehler();
      return meldung(this, `${Assets.name(this.aktiv)}: „${sprueche[this.aktiv]}“\nDas ist eine Aufgabe für ${Assets.name(fig)}. Tippe oben auf das Porträt.`, 3000);
    }
    this.scene.pause();
    this.scene.launch('Puzzle', {
      raetsel: r,
      onFertig: (e: PuzzleErgebnis) => {
        this.scene.resume();
        this.fort.hinweise += e.hinweise;
        this.fort.fehler += e.fehler;
        if (e.geloest) {
          this.fort.geloest.push(id);
          SaveManager.speichern();
          Sound.erfolg();
          if (r.belohnung === 'prisma') this.prismaAnimation();
          const danach = () => { this.erkundung(); };
          if (r.erfolg) this.dialog.zeige([r.erfolg], danach);
          else danach();
        } else SaveManager.speichern();
      }
    });
  }

  private pruefeFertig() {
    const raetsel = this.szene.raetsel ?? [];
    if (raetsel.every((r, i) => this.fort.geloest.includes(this.rid(r, i)))) {
      this.time.delayedCall(600, () => this.wahlOderWeiter());
    }
  }

  private laufe(x: number, dann?: () => void) {
    if (!this.spieler || this.dialog.aktiv) return;
    this.tweens.killTweensOf(this.spieler);
    const d = Math.abs(this.spieler.x - x);
    this.spieler.setFlipX(x < this.spieler.x);
    this.tweens.add({
      targets: this.spieler, x, duration: Math.min(900, d * 1.6), ease: 'Sine.inOut',
      onComplete: () => dann?.()
    });
  }

  private crewLeiste() {
    const W = this.scale.width;
    const hoch = isPortrait(this);
    const groesse = hoch ? 84 : 72;
    const crew = CONFIG.crewReihenfolge;
    const startX = hoch ? W / 2 - ((crew.length - 1) * (groesse + 12)) / 2 : W - 170 - (crew.length - 1) * (groesse + 10);
    const y = hoch ? 70 : 44;
    this.crewKnoepfe.clear();
    crew.forEach((id, i) => {
      const x = startX + i * (groesse + (hoch ? 12 : 10));
      const bild = this.add.image(0, 0, Assets.portraitKey(id, 'neutral'));
      const sk = (groesse * 1.4) / bild.width;
      bild.setScale(sk).setY(bild.height * 0.08 * sk); // Gesicht (ca. 42 % Höhe) mittig
      const maske = this.make.graphics({}, false).fillRect(x - groesse / 2, y - groesse / 2, groesse, groesse);
      bild.setMask(maske.createGeometryMask());
      const rand = this.add.rectangle(0, 0, groesse, groesse).setStrokeStyle(id === this.aktiv ? 4 : 2, id === this.aktiv ? F.messingHell : 0x55524a);
      const name = this.add.text(0, groesse / 2 + 2, Assets.name(id).split(' ').pop()!, textStil(this, 0.018, id === this.aktiv ? F.messingHell : F.pergament)).setOrigin(0.5, 0);
      const c = this.add.container(x, y, [bild, rand, name]).setSize(groesse, groesse).setInteractive({ useHandCursor: true });
      c.on('pointerup', (_p: unknown, _x: unknown, _y: unknown, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        this.wechsle(id);
      });
      this.ebene.add(c);
      this.crewKnoepfe.set(id, c);
    });
  }

  private wechsle(id: CrewId) {
    if (id === this.aktiv) return;
    if (!this.spieler) return;
    this.aktiv = id;
    Sound.klick();
    this.spieler.setTexture(Assets.spriteKey(id));
    this.crewKnoepfe.forEach((c, cid) => {
      const rand = c.list[1] as Phaser.GameObjects.Rectangle;
      const name = c.list[2] as Phaser.GameObjects.Text;
      rand.setStrokeStyle(cid === id ? 4 : 2, cid === id ? F.messingHell : 0x55524a);
      name.setColor(hex(cid === id ? F.messingHell : F.pergament));
    });
    if (this.spieler) {
      const p = this.add.particles(this.spieler.x, this.spieler.y - 60, 'funke', {
        speed: 80, lifespan: 500, scale: { start: 0.5, end: 0 }, tint: Assets.farbe(id), emitting: false
      });
      p.explode(16);
      this.time.delayedCall(700, () => p.destroy());
    }
  }

  private prismaAnimation() {
    if (!this.spieler) return;
    const p = this.add.image(this.spieler.x, this.spieler.y - 100, 'prisma').setDepth(800).setScale(0.2);
    this.tweens.add({ targets: p, scale: 1.6, duration: 400, yoyo: true, hold: 300, onComplete: () => p.destroy() });
  }

  // ------------------------------------------------------------------- UI

  private ortsBanner(ort: string) {
    const W = this.scale.width;
    const t = this.add.text(W / 2, this.scale.height * 0.38, ort.toUpperCase(), textStil(this, 0.036, F.messingHell, {
      fontStyle: 'bold', letterSpacing: 4, align: 'center', wordWrap: { width: W * 0.9 }
    } as Phaser.Types.GameObjects.Text.TextStyle)).setOrigin(0.5).setAlpha(0).setDepth(400);
    const linie = this.add.rectangle(W / 2, t.y + fs(this, 0.04), Math.min(t.width, W * 0.8), 2, F.messing).setAlpha(0).setDepth(400);
    this.tweens.add({ targets: [t, linie], alpha: 1, duration: 500, yoyo: true, hold: 900, onComplete: () => { t.destroy(); linie.destroy(); } });
  }

  private pauseMenue() {
    const W = this.scale.width, H = this.scale.height;
    const sperre = this.add.rectangle(0, 0, W, H, 0x000000, 0.6).setOrigin(0).setInteractive().setDepth(950);
    const bw = Math.min(W * 0.8, 460), bh = 300;
    const r = rahmen(this, W / 2 - bw / 2, H / 2 - bh / 2, bw, bh).setDepth(951);
    const t = this.add.text(W / 2, H / 2 - bh / 2 + 24, `Episode ${this.ep.nummer ?? ''}: ${this.ep.titel}`, textStil(this, 0.028, F.messing, { align: 'center', wordWrap: { width: bw - 40 } })).setOrigin(0.5, 0).setDepth(952);
    const zu = () => [sperre, r, t, k1, k2].forEach((o) => o.destroy());
    const k1 = knopf(this, W / 2, H / 2 + 10, 'Weiterspielen', zu, { breite: bw * 0.7 }).setDepth(952);
    const k2 = knopf(this, W / 2, H / 2 + 90, 'Zum Hauptmenü (gespeichert)', () => this.scene.start('Menu'), { breite: bw * 0.7, klein: true }).setDepth(952);
  }
}
