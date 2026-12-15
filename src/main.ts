import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { EpisodeScene } from './scenes/EpisodeScene';
import { PuzzleScene } from './scenes/PuzzleScene';
import { ResultScene } from './scenes/ResultScene';
import { CONFIG } from './core/config';
import { pruefeKaufRueckkehr } from './ui/Overlay';

/** Hoch- oder Querformat: logische Auflösung passend zur Ausrichtung des Geräts. */
function groesse() {
  const w = window.innerWidth, h = window.innerHeight;
  const clamp = (v: number, a: number, b: number) => Math.round(Math.min(b, Math.max(a, v)));
  // kurze Kante fix 720, lange Kante folgt dem Seitenverhältnis (weniger Balken auf modernen Handys)
  return h > w * 1.05 ? { width: 720, height: clamp((720 * h) / w, 1280, 1640) } : { width: clamp((720 * w) / h, 1280, 1640), height: 720 };
}

const g = groesse();
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: CONFIG.farben.nacht,
  width: g.width,
  height: g.height,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true, roundPixels: false },
  input: { activePointers: 2 },
  scene: [BootScene, MenuScene, EpisodeScene, PuzzleScene, ResultScene]
});

// Bei Drehung des Geräts Auflösung wechseln und aktive Szenen neu aufbauen (Fortschritt liegt im Speicherstand).
let timer: number | undefined;
window.addEventListener('resize', () => {
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    const n = groesse();
    if (n.width === game.scale.width && n.height === game.scale.height) return;
    game.scale.setGameSize(n.width, n.height);
    const aktiv = game.scene.getScenes(true);
    // Rätsel-Overlay schließen; die Episode startet die aktuelle Szene neu
    aktiv.filter((s) => s.scene.key === 'Puzzle').forEach((s) => s.scene.stop());
    aktiv.filter((s) => s.scene.key !== 'Puzzle').forEach((s) => s.scene.restart());
  }, 250);
});

pruefeKaufRueckkehr();

if (import.meta.env.DEV) (window as unknown as { __game: Phaser.Game }).__game = game;
