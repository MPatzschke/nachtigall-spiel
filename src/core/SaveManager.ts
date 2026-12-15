import { CONFIG } from './config';
import { backend } from './BackendClient';

export interface EpisodenFortschritt {
  abgeschlossen: boolean;
  sterne: number;           // beste Wertung 0–3
  szene?: string;           // zuletzt erreichte Szene (Weiterspielen)
  geloest: string[];        // gelöste Rätsel-IDs der laufenden Partie
  boni: string[];
  hinweise: number;
  fehler: number;
}

export interface SaveData {
  version: 1;
  spielerId: string;
  erstellt: string;
  geaendert: string;
  episoden: Record<string, EpisodenFortschritt>;
  kosmetik: { schiffsfarbe: string; outfits: Record<string, string> };
  einstellungen: { ton: boolean; textTempo: number };
  /** lokal zwischengespeicherte Berechtigungen; maßgeblich ist immer der Server */
  berechtigungen: string[];
}

const uuid = () =>
  (crypto as Crypto & { randomUUID?: () => string }).randomUUID?.() ??
  'p-' + Math.random().toString(36).slice(2) + Date.now().toString(36);

function neu(): SaveData {
  const t = new Date().toISOString();
  return {
    version: 1,
    spielerId: uuid(),
    erstellt: t,
    geaendert: t,
    episoden: {},
    kosmetik: { schiffsfarbe: 'messing', outfits: {} },
    einstellungen: { ton: true, textTempo: 1 },
    berechtigungen: []
  };
}

class SaveManagerImpl {
  data: SaveData;

  constructor() {
    this.data = this.laden();
  }

  private laden(): SaveData {
    try {
      const raw = localStorage.getItem(CONFIG.saveKey);
      if (raw) {
        const d = JSON.parse(raw) as SaveData;
        if (d.version === 1) return { ...neu(), ...d };
      }
    } catch {
      /* defekter oder fehlender Speicher: neu anlegen */
    }
    return neu();
  }

  speichern() {
    this.data.geaendert = new Date().toISOString();
    try {
      localStorage.setItem(CONFIG.saveKey, JSON.stringify(this.data));
    } catch {
      /* z. B. privater Modus – Spiel läuft trotzdem */
    }
    void backend.speichereStand(this.data);
  }

  ep(id: string): EpisodenFortschritt {
    return (this.data.episoden[id] ??= { abgeschlossen: false, sterne: 0, geloest: [], boni: [], hinweise: 0, fehler: 0 });
  }

  /** Nur lesen, ohne einen Eintrag anzulegen. */
  lese(id: string): EpisodenFortschritt {
    return this.data.episoden[id] ?? { abgeschlossen: false, sterne: 0, geloest: [], boni: [], hinweise: 0, fehler: 0 };
  }

  starteEpisode(id: string, fortsetzen: boolean) {
    const e = this.ep(id);
    if (!fortsetzen) Object.assign(e, { szene: undefined, geloest: [], boni: [], hinweise: 0, fehler: 0 });
    this.speichern();
    return e;
  }

  schliesseAb(id: string, sterne: number) {
    const e = this.ep(id);
    e.abgeschlossen = true;
    e.sterne = Math.max(e.sterne, sterne);
    e.szene = undefined;
    this.speichern();
  }

  zuruecksetzen() {
    const id = this.data.spielerId;
    this.data = neu();
    this.data.spielerId = id;
    this.speichern();
  }

  /** Server-Stand übernehmen, falls neuer (Backend vorbereitet). */
  async synchronisieren() {
    const remote = await backend.ladeStand(this.data.spielerId);
    if (remote && remote.geaendert > this.data.geaendert) {
      this.data = { ...neu(), ...remote, spielerId: this.data.spielerId, berechtigungen: this.data.berechtigungen };
      localStorage.setItem(CONFIG.saveKey, JSON.stringify(this.data));
    }
  }
}

export const SaveManager = new SaveManagerImpl();
