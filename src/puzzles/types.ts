import Phaser from 'phaser';

export interface PuzzleKontext {
  scene: Phaser.Scene;
  /** Spielfläche, in die das Rätsel zeichnen darf */
  bereich: Phaser.Geom.Rectangle;
  parameter: Record<string, unknown>;
  /** Akzentfarbe der zuständigen Figur */
  farbe: number;
  fehler(): void;
  geloest(): void;
  status(text: string): void;
}

export interface PuzzleInstanz {
  /** Führt einen Tipp aus (z. B. markiert ein Feld). Gibt den Tipptext zurück. */
  tipp(): string;
}

export type PuzzleFabrik = (k: PuzzleKontext) => PuzzleInstanz;

export function param<T>(k: PuzzleKontext, name: string, standard: T): T {
  const v = k.parameter[name];
  return (v === undefined ? standard : v) as T;
}
