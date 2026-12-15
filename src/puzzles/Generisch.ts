import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { knopf, textStil } from '../ui/widgets';
import { param, type PuzzleFabrik } from './types';

/**
 * Datengetriebene Rätseltypen für neue Episoden ohne Code-Änderung.
 *
 * auswahl:     parameter { frage, optionen: string[], loesung: number }
 * reihenfolge: parameter { frage, elemente: string[] (in richtiger Reihenfolge) }
 */
export const auswahl: PuzzleFabrik = (k) => {
  const frage = param(k, 'frage', '');
  const optionen = param<string[]>(k, 'optionen', ['Weiter']);
  const loesung = param<number>(k, 'loesung', 0);
  const { scene: s, bereich: b } = k;
  s.add.text(b.centerX, b.y + 10, frage, textStil(s, 0.032, CONFIG.farben.pergament, { align: 'center', wordWrap: { width: b.width * 0.9 } })).setOrigin(0.5, 0);
  const knoepfe = optionen.map((o, i) =>
    knopf(s, b.centerX, b.y + b.height * 0.32 + i * Math.min(70, b.height * 0.16), o, () => {
      if (i === loesung) { Sound.erfolg(); k.geloest(); }
      else { Sound.fehler(); k.fehler(); knoepfe[i].setAktiv(false); }
    }, { breite: b.width * 0.8, klein: true })
  );
  k.status('Wähle eine Antwort.');
  return {
    tipp() {
      const falsch = knoepfe.findIndex((kn, i) => i !== loesung && kn.alpha === 1 && kn.visible);
      if (falsch >= 0) knoepfe[falsch].setVisible(false);
      return 'Eine falsche Antwort wurde entfernt.';
    }
  };
};

export const reihenfolge: PuzzleFabrik = (k) => {
  const frage = param(k, 'frage', 'Bringe in die richtige Reihenfolge.');
  const elemente = param<string[]>(k, 'elemente', []);
  const { scene: s, bereich: b } = k;
  s.add.text(b.centerX, b.y + 10, frage, textStil(s, 0.03, CONFIG.farben.pergament, { align: 'center', wordWrap: { width: b.width * 0.9 } })).setOrigin(0.5, 0);
  const gemischt = elemente.map((e, i) => ({ e, i })).sort(() => Math.random() - 0.5);
  let naechstes = 0;
  const knoepfe = gemischt.map(({ e, i }, n) => {
    const kn = knopf(s, b.centerX, b.y + b.height * 0.28 + n * Math.min(64, b.height * 0.14), e, () => {
      if (i === naechstes) {
        kn.setAktiv(false).setBeschriftung(`${naechstes + 1}. ${e}`);
        naechstes++;
        if (naechstes === elemente.length) k.geloest();
      } else {
        Sound.fehler();
        k.fehler();
        naechstes = 0;
        knoepfe.forEach((x, j) => x.setAktiv(true).setBeschriftung(gemischt[j].e));
      }
    }, { breite: b.width * 0.75, klein: true });
    return kn;
  });
  k.status('Tippe die Einträge der Reihe nach an.');
  return { tipp: () => `Als Nächstes: „${elemente[naechstes]}“` };
};
