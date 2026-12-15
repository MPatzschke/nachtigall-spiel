import { bruecke } from './Bruecke';
import { pflanze } from './Pflanze';
import { code } from './Code';
import { linse } from './Linse';
import { auswahl, reihenfolge } from './Generisch';
import type { PuzzleFabrik } from './types';

/**
 * Rätseltyp-Registry: "typ" im Episoden-JSON -> Implementierung.
 * Neue Spielprinzipien werden hier einmalig registriert und sind dann in jeder Episode nutzbar.
 */
export const PUZZLES: Record<string, PuzzleFabrik> = {
  bruecke,
  pflanze,
  code,
  linse,
  auswahl,
  reihenfolge
};

/** Zuordnung Figur -> zuständige Kernfähigkeit (für Hinweise im Spiel). */
export const FAEHIGKEIT: Record<string, string> = {
  ilka: 'Navigation und Karten',
  bosco: 'Funk und Codes',
  quirl: 'Schwarmformen',
  odalys: 'Pflanzenkunde'
};
