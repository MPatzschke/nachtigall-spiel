// Datenmodell der Episoden-JSONs (Deutsch, wie in den Story-Dateien).
export type Emotion = 'neutral' | 'froh' | 'besorgt' | 'entschlossen';
export type CrewId = 'ilka' | 'bosco' | 'quirl' | 'odalys';

export interface Zeile {
  sprecher: string;
  text: string;
  emotion?: Emotion;
}

export interface Raetsel {
  id?: string;
  typ: string;
  figur: string;
  titel?: string;
  hinweis: string;
  belohnung?: string;
  pos?: [number, number];
  voraussetzung?: string[];
  gesperrt_text?: string;
  parameter?: Record<string, unknown>;
  erfolg?: Zeile;
}

export interface Objekt {
  titel: string;
  pos?: [number, number];
  zeilen: Zeile[];
}

export interface Wahl {
  text: string;
  folge: string;
  bonus?: string;
}

export interface Szene {
  id: string;
  ort: string;
  hintergrund?: string;
  aufgabe?: string;
  zeilen: Zeile[];
  raetsel?: Raetsel[];
  objekte?: Objekt[];
  wahl?: Wahl[];
  folge?: string;
  cliffhanger?: string;
}

export interface Bonus {
  titel: string;
  text: string;
  erlass?: number;
}

export interface Episode {
  id: string;
  nummer?: number;
  titel: string;
  spielprinzip: string;
  start?: string;
  naechste?: string;
  wertung?: { hinweis_kostet?: number; fehler_pro_punkt?: number };
  boni?: Record<string, Bonus>;
  szenen: Szene[];
}

export interface KatalogEintrag {
  id: string;
  nummer: number;
  titel: string;
  spielprinzip: string;
  datei: string;
  paket: string;
}

export interface Katalog {
  pakete: Record<string, { titel: string; produkt?: string; preis?: string | null }>;
  episoden: KatalogEintrag[];
}

export interface FigurAsset {
  name: string;
  rolle: string;
  farbe: string;
  portraets: Partial<Record<Emotion, string | null>>;
  spielfigur: string | null;
}

export interface AssetConfig {
  figuren: Record<string, FigurAsset>;
  sprecher_alias: Record<string, string>;
  hintergruende: Record<string, string | null>;
  musik: Record<string, string | null>;
}
