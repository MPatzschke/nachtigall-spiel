import { Sound } from '../core/Sound';
import { param, type PuzzleFabrik } from './types';

/** Bosco: Lichtmuster am Funkpult wiederholen (mehrere Runden, wachsende Länge). */
export const code: PuzzleFabrik = (k) => {
  const anzahl = param<number>(k, 'lampen', 4);
  const runden = param<number[]>(k, 'runden', [3, 4, 5]);
  const farben = [0xd9a441, 0x7fa7a3, 0xc97a8f, 0x9fd36b, 0x8f8fd9, 0xe07a4a].slice(0, anzahl);
  const toene = [392, 494, 587, 698, 784, 880];
  const zeichen = ['·', '—', '··', '·—', '—·', '——'];
  const folge = Array.from({ length: Math.max(...runden) }, () => Math.floor(Math.random() * anzahl));
  const { scene: s, bereich: b } = k;
  let runde = 0, eingabe: number[] = [], spielt = false;

  const r = Math.min(b.width / (anzahl * 2.6), b.height * 0.22);
  const lampen = farben.map((f, i) => {
    const x = b.centerX + (i - (anzahl - 1) / 2) * r * 2.5, y = b.centerY;
    const glas = s.add.circle(x, y, r, f, 0.25).setStrokeStyle(4, 0x2a1d0f);
    const glow = s.add.circle(x, y, r * 1.5, f, 0).setBlendMode('ADD');
    s.add.text(x, y + r + 16, zeichen[i], { fontFamily: 'Courier New', fontSize: `${Math.round(r * 0.5)}px`, color: '#efe2c4' }).setOrigin(0.5, 0);
    glas.setInteractive({ useHandCursor: true }).on('pointerup', () => druecken(i));
    return { glas, glow };
  });

  const leuchte = (i: number, dauer: number) => {
    const l = lampen[i];
    l.glas.setFillStyle(farben[i], 1);
    l.glow.setFillStyle(farben[i], 0.35);
    Sound.ton(toene[i], dauer / 1000, 'sine', 0.1);
    s.time.delayedCall(dauer, () => { l.glas.setFillStyle(farben[i], 0.25); l.glow.setFillStyle(farben[i], 0); });
  };

  const abspielen = (langsam = false) => {
    spielt = true;
    eingabe = [];
    const len = runden[runde];
    const takt = langsam ? 900 : 620;
    k.status(`Runde ${runde + 1} von ${runden.length}: Hör zu und schau hin …`);
    for (let i = 0; i < len; i++) s.time.delayedCall(700 + i * takt, () => leuchte(folge[i], takt * 0.7));
    s.time.delayedCall(700 + len * takt, () => { spielt = false; k.status(`Runde ${runde + 1} von ${runden.length}: Jetzt du! (${len} Signale)`); });
  };

  const druecken = (i: number) => {
    if (spielt) return;
    leuchte(i, 250);
    eingabe.push(i);
    const pos = eingabe.length - 1;
    if (folge[pos] !== i) {
      Sound.fehler();
      k.fehler();
      k.status('Falsches Signal. Das Pult knistert beleidigt. Noch einmal …');
      s.time.delayedCall(900, () => abspielen());
      spielt = true;
      return;
    }
    if (eingabe.length === runden[runde]) {
      runde++;
      if (runde >= runden.length) { spielt = true; k.geloest(); }
      else s.time.delayedCall(700, () => abspielen());
    }
  };

  abspielen();
  return {
    tipp() {
      abspielen(true);
      return 'Bosco summt die Folge langsam mit. Die Zeichen unter den Lampen helfen beim Merken.';
    }
  };
};
