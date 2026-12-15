import { SaveManager } from './SaveManager';

/** Kleine WebAudio-Synthese (keine Audiodateien nötig, keine Lizenzfragen). */
let ac: AudioContext | null = null;
const ctx = () => (ac ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)());

export const Sound = {
  ton(freq: number, dauer = 0.25, typ: OscillatorType = 'sine', lautst = 0.12) {
    if (!SaveManager.data.einstellungen.ton) return;
    try {
      const c = ctx();
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = typ;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, c.currentTime);
      g.gain.linearRampToValueAtTime(lautst, c.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dauer);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + dauer + 0.05);
    } catch {
      /* Audio nicht verfügbar */
    }
  },
  klick() { this.ton(660, 0.06, 'triangle', 0.05); },
  erfolg() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.ton(f, 0.35, 'triangle', 0.08), i * 110)); },
  fehler() { this.ton(140, 0.3, 'sawtooth', 0.05); },
  surren() { this.ton(220 + Math.random() * 80, 0.08, 'square', 0.02); }
};
