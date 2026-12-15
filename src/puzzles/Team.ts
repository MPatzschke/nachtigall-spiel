import Phaser from 'phaser';
import { CONFIG } from '../core/config';
import { Sound } from '../core/Sound';
import { knopf, textStil, type Knopf } from '../ui/widgets';
import { param, type PuzzleFabrik } from './types';

interface Schritt { figur: string; aufgabe: string; optionen: string[]; loesung: number }
const CREW = ['Ilka', 'Bosco', 'Quirl', 'Odalys'];

/** Teamwechsel-Rätsel: Jeder Schritt verlangt eine bestimmte Figur. Erst wechseln, dann antworten. */
export const team: PuzzleFabrik = (k) => {
  const schritte = param<Schritt[]>(k, 'schritte', []);
  const { scene: s, bereich: b } = k;
  let aktiv = CREW[0], i = 0, tippFigur = false;
  const leiste: Knopf[] = CREW.map((n, j) => knopf(s, b.x + b.width * (0.14 + j * 0.24), b.y + 24, n, () => { aktiv = n; tippFigur = false; zeichne(); }, { klein: true, breite: b.width * 0.22 }));
  let inhalt: Phaser.GameObjects.GameObject[] = [];

  const zeichne = () => {
    inhalt.forEach((o) => o.destroy());
    inhalt = [];
    leiste.forEach((kn, j) => kn.setAlpha(CREW[j] === aktiv ? 1 : 0.55));
    if (tippFigur) leiste.forEach((kn, j) => { if (schritte[i].figur.startsWith(CREW[j])) kn.setAlpha(1); });
    if (i >= schritte.length) return;
    const st = schritte[i];
    inhalt.push(s.add.text(b.centerX, b.y + 76, `Schritt ${i + 1} von ${schritte.length}`, textStil(s, 0.02, CONFIG.farben.messing)).setOrigin(0.5, 0));
    inhalt.push(s.add.text(b.centerX, b.y + 104, st.aufgabe, textStil(s, 0.027, CONFIG.farben.pergament, { align: 'center', wordWrap: { width: b.width * 0.9 } })).setOrigin(0.5, 0));
    const richtig = st.figur.startsWith(aktiv);
    st.optionen.forEach((o, j) => {
      const kn = knopf(s, b.centerX, b.y + b.height * 0.5 + j * 62, o, () => {
        if (!richtig) { Sound.fehler(); k.status(`Das ist keine Aufgabe für ${aktiv}. Wer kann das am besten? Wechsle oben die Figur.`); return; }
        if (j === st.loesung) { Sound.erfolg(); i++; tippFigur = false; if (i >= schritte.length) k.geloest(); else { k.status(''); zeichne(); } }
        else { Sound.fehler(); k.fehler(); k.status('Das war nicht die richtige Antwort.'); }
      }, { breite: b.width * 0.8, klein: true });
      if (!richtig) kn.setAlpha(0.55);
      inhalt.push(kn);
    });
  };
  zeichne();
  k.status('Wechsle oben zur passenden Figur, dann wähle die Antwort.');
  return { tipp() { tippFigur = true; zeichne(); return `Hier ist ${schritte[Math.min(i, schritte.length - 1)].figur} gefragt.`; } };
};
