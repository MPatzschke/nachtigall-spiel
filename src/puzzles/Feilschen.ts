import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { knopf, textStil } from '../ui/widgets';
import { param, type PuzzleFabrik } from './types';

/** Bosco feilscht: Angebot machen, an der Reaktion erkennen, wie nah man dem Mindestpreis ist. */
export const feilschen: PuzzleFabrik = (k) => {
  const grenze = param<number>(k, 'grenze', 60);
  const min = param<number>(k, 'min', 10), max = param<number>(k, 'max', 120), schritt = param<number>(k, 'schritt', 5);
  const runden = param<number>(k, 'runden', 5);
  const ware = param<string>(k, 'ware', 'die Ware');
  const wer = param<string>(k, 'haendler', 'Die Händlerin');
  const { scene: s, bereich: b } = k;
  let angebot = Math.round((min + (max - min) * 0.2) / schritt) * schritt, rest = runden, fertig = false;

  s.add.text(b.centerX, b.y + 6, `${wer} verlangt viel für ${ware}.\nWie viel Talern bietest du?`, textStil(s, 0.028, CONFIG.farben.pergament, { align: 'center', wordWrap: { width: b.width * 0.9 } })).setOrigin(0.5, 0);
  const zahl = s.add.text(b.centerX, b.y + b.height * 0.3, '', textStil(s, 0.1, CONFIG.farben.messingHell, { fontStyle: 'bold' })).setOrigin(0.5);
  const antwort = s.add.text(b.centerX, b.y + b.height * 0.52, '', textStil(s, 0.026, 0xf3d48a, { align: 'center', fontStyle: 'italic', wordWrap: { width: b.width * 0.9 } })).setOrigin(0.5, 0.5);
  const zeige = () => { zahl.setText(`${angebot} T`); };
  zeige();
  const aendern = (d: number) => { if (fertig) return; angebot = Math.max(min, Math.min(max, angebot + d)); Sound.klick(); zeige(); };
  knopf(s, b.centerX - b.width * 0.3, b.y + b.height * 0.3, '− ' + schritt, () => aendern(-schritt), { klein: true, breite: 120 });
  knopf(s, b.centerX + b.width * 0.3, b.y + b.height * 0.3, '+ ' + schritt, () => aendern(schritt), { klein: true, breite: 120 });
  knopf(s, b.centerX, b.y + b.height * 0.76, 'Angebot machen', () => {
    if (fertig) return;
    rest--;
    const nah = angebot / grenze;
    if (angebot >= grenze) {
      fertig = true;
      antwort.setText(`${wer} seufzt. „Einverstanden. Aber nur, weil ihr nett seid.“`);
      k.geloest();
      return;
    }
    Sound.fehler();
    antwort.setText(nah > 0.85 ? `${wer} zögert. „Fast … da fehlt nur ein Hauch.“` : nah > 0.6 ? `${wer} wiegt den Kopf. „Mutig. Aber noch nicht genug.“` : `${wer} lacht. „Dafür bekommt ihr höchstens den Staub.“`);
    if (rest <= 0) {
      k.fehler();
      rest = runden;
      antwort.setText(`${wer} schenkt Tee nach. „Neue Runde, neues Glück.“`);
    }
    k.status(`Verbleibende Versuche: ${rest}`);
  }, { breite: 280 });
  k.status(`Verbleibende Versuche: ${rest}`);
  return {
    tipp() {
      const lo = Math.floor((grenze - 15) / schritt) * schritt, hi = Math.ceil((grenze + 10) / schritt) * schritt;
      return `Boscos Gefühl sagt: der Preis liegt zwischen ${lo} und ${hi} Talern.`;
    }
  };
};
