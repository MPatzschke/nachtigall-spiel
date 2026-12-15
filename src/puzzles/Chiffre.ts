import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { knopf, textStil } from '../ui/widgets';
import { param, type PuzzleFabrik } from './types';

const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const schiebe = (t: string, n: number) => [...t].map((ch) => (A.includes(ch) ? A[(A.indexOf(ch) + n + 26) % 26] : ch)).join('');

/**
 * Bosco entschlüsselt: Caesar-Verschiebung per Tasten einstellen.
 * modus "umkehr": zusätzlich ist der Text rückwärts geschrieben (Taste "Umkehren").
 * parameter: klartext (A–Z und Leerzeichen), verschiebung, modus, hinweisText
 */
export const chiffre: PuzzleFabrik = (k) => {
  const klar = param<string>(k, 'klartext', 'LICHT').toUpperCase();
  const v = param<number>(k, 'verschiebung', 3);
  const umkehr = param<string>(k, 'modus', 'caesar') === 'umkehr';
  const hinweis = param<string>(k, 'hinweisText', '');
  const { scene: s, bereich: b } = k;
  let geheim = schiebe(klar, v);
  if (umkehr) geheim = [...geheim].reverse().join('');
  let schluessel = 0, gedreht = false, fertig = false;

  s.add.text(b.centerX, b.y + 4, 'Aufgefangen:', textStil(s, 0.024, CONFIG.farben.pergament)).setOrigin(0.5, 0);
  s.add.text(b.centerX, b.y + 40, geheim, { fontFamily: CONFIG.fonts.mono, fontSize: `${Math.min(56, Math.floor(b.width / (geheim.length * 0.75)))}px`, color: '#7fa7a3' }).setOrigin(0.5, 0);
  if (hinweis) s.add.text(b.centerX, b.y + 112, hinweis, textStil(s, 0.022, 0xb9c7d2, { align: 'center', fontStyle: 'italic', wordWrap: { width: b.width * 0.9 } })).setOrigin(0.5, 0);
  const aus = s.add.text(b.centerX, b.centerY + 30, '', { fontFamily: CONFIG.fonts.mono, fontSize: `${Math.min(60, Math.floor(b.width / (geheim.length * 0.75)))}px`, color: '#f3d48a' }).setOrigin(0.5);
  const sl = s.add.text(b.centerX, b.centerY + 90, '', textStil(s, 0.026, CONFIG.farben.pergament)).setOrigin(0.5);

  const berechne = () => {
    let t = schiebe(geheim, -schluessel);
    if (umkehr && gedreht) t = [...t].reverse().join('');
    return t;
  };
  const zeige = () => {
    const t = berechne();
    aus.setText(t);
    sl.setText(`Schlüssel: ${schluessel}`);
    if (!fertig && t === klar) { fertig = true; aus.setColor('#9fd36b'); k.geloest(); }
  };
  const y = b.bottom - 50;
  knopf(s, b.centerX - 200, y, '◀', () => { schluessel = (schluessel + 25) % 26; Sound.ton(300 + schluessel * 12, 0.06); zeige(); }, { klein: true, breite: 90 });
  knopf(s, b.centerX - 90, y, '▶', () => { schluessel = (schluessel + 1) % 26; Sound.ton(300 + schluessel * 12, 0.06); zeige(); }, { klein: true, breite: 90 });
  if (umkehr) knopf(s, b.centerX + 100, y, 'Umkehren', () => { gedreht = !gedreht; zeige(); }, { klein: true, breite: 170 });
  k.status(umkehr ? 'Drehe am Schlüssel und kehre den Text um, bis er lesbar wird.' : 'Drehe am Schlüssel, bis ein lesbares Wort erscheint.');
  zeige();
  return {
    tipp() {
      return `Der Schlüssel ist ${v}.${umkehr ? ' Der Text ist außerdem rückwärts geschrieben.' : ''}`;
    }
  };
};
