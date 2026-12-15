import { bruecke } from './Bruecke';
import { pflanze } from './Pflanze';
import { code } from './Code';
import { linse } from './Linse';
import { auswahl, reihenfolge } from './Generisch';
import { schleichen } from './Schleichen';
import { feilschen } from './Feilschen';
import { chiffre } from './Chiffre';
import { schwarm } from './Schwarm';
import { karte } from './Karte';
import { takt } from './Takt';
import { team } from './Team';
import { schloss } from './Schloss';
import { kartenwahl } from './Kartenwahl';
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
  reihenfolge,
  schleichen,
  feilschen,
  chiffre,
  schwarm,
  karte,
  takt,
  team,
  schloss,
  kartenwahl
};

/** Zuordnung Figur -> zuständige Kernfähigkeit (für Hinweise im Spiel). */
export const FAEHIGKEIT: Record<string, string> = {
  ilka: 'Navigation und Karten',
  bosco: 'Funk und Codes',
  quirl: 'Schwarmformen',
  odalys: 'Pflanzenkunde'
};
