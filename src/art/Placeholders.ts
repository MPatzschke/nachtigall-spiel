import Phaser from 'phaser';
import type { Emotion } from '../core/types';

/**
 * Prozedurale Platzhalter im "gemalten" Stil: Silhouetten mit Randlicht,
 * Pinselstrich-Rauschen und Vignette. Werden automatisch durch echte Bilder
 * ersetzt, sobald in public/assets/assets.json ein Pfad eingetragen ist.
 */

type Ctx = CanvasRenderingContext2D;

// deterministischer Zufall, damit Platzhalter stabil aussehen
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvas(scene: Phaser.Scene, key: string, w: number, h: number) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h)!;
  return { tex, ctx: tex.getContext() };
}

function pinsel(ctx: Ctx, w: number, h: number, farbe: string, n: number, seed: number, alpha = 0.05) {
  const r = rng(seed);
  ctx.save();
  ctx.strokeStyle = farbe;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = alpha * (0.4 + r());
    ctx.lineWidth = 2 + r() * 10;
    const x = r() * w, y = r() * h, a = -0.6 + r() * 0.5, l = 20 + r() * 80;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 + 6, x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.restore();
}

function vignette(ctx: Ctx, w: number, h: number, staerke = 0.75) {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${staerke})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function sterne(ctx: Ctx, w: number, h: number, n: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = 0.2 + r() * 0.8;
    ctx.fillStyle = r() > 0.85 ? '#f3d48a' : '#e8eef2';
    const s = r() * 1.8 + 0.3;
    ctx.fillRect(r() * w, r() * h, s, s);
  }
  ctx.globalAlpha = 1;
}

function felsen(ctx: Ctx, x: number, y: number, rx: number, ry: number, seed: number, farbe = '#1b2328', licht = '#3d4a4f') {
  const r = rng(seed);
  ctx.save();
  ctx.beginPath();
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.75 + r() * 0.35;
    const px = x + Math.cos(a) * rx * k;
    const py = y + Math.sin(a) * ry * k * (Math.sin(a) > 0 ? 1.6 : 0.6);
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = farbe;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = licht;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(x - rx, y - ry * 0.7, rx * 2, ry * 0.35);
  ctx.restore();
}

function leuchtturm(ctx: Ctx, x: number, y: number, s: number, an: boolean) {
  ctx.fillStyle = '#20292e';
  ctx.beginPath();
  ctx.moveTo(x - 6 * s, y);
  ctx.lineTo(x - 3.5 * s, y - 34 * s);
  ctx.lineTo(x + 3.5 * s, y - 34 * s);
  ctx.lineTo(x + 6 * s, y);
  ctx.fill();
  ctx.fillRect(x - 5 * s, y - 40 * s, 10 * s, 6 * s);
  if (an) {
    const g = ctx.createRadialGradient(x, y - 37 * s, 0, x, y - 37 * s, 40 * s);
    g.addColorStop(0, 'rgba(255,226,150,0.9)');
    g.addColorStop(1, 'rgba(255,200,100,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 40 * s, y - 77 * s, 80 * s, 80 * s);
  } else {
    ctx.fillStyle = '#3a4248';
    ctx.fillRect(x - 3 * s, y - 39 * s, 6 * s, 4 * s);
  }
}

// ---------------------------------------------------------------- Figuren

interface FigurStil {
  haut: string;   // Silhouettenfarbe
  licht: string;  // Randlicht
}

function kopfUndSchultern(ctx: Ctx, w: number, h: number, neigung: number, breite = 1) {
  ctx.save();
  ctx.translate(w / 2, h * 0.42);
  ctx.rotate(neigung);
  // Hals
  ctx.fillRect(-w * 0.06, w * 0.08, w * 0.12, w * 0.18);
  // Kopf
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.15, w * 0.19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Schultern
  ctx.beginPath();
  ctx.moveTo(w * (0.5 - 0.42 * breite), h);
  ctx.bezierCurveTo(w * (0.5 - 0.42 * breite), h * 0.72, w * 0.36, h * 0.66, w * 0.5, h * 0.66);
  ctx.bezierCurveTo(w * 0.64, h * 0.66, w * (0.5 + 0.42 * breite), h * 0.72, w * (0.5 + 0.42 * breite), h);
  ctx.closePath();
  ctx.fill();
}

const EMO: Record<Emotion, { neigung: number; licht: number; warm: number }> = {
  neutral: { neigung: 0, licht: 0.55, warm: 0 },
  froh: { neigung: -0.06, licht: 0.8, warm: 1 },
  besorgt: { neigung: 0.08, licht: 0.4, warm: -1 },
  entschlossen: { neigung: -0.02, licht: 1, warm: 0.4 }
};

function figurZeichnen(ctx: Ctx, w: number, h: number, id: string, emo: Emotion, akzent: string) {
  const e = EMO[emo];
  const st: FigurStil = { haut: '#0f1519', licht: akzent };
  const r = rng(id.length * 97 + emo.length);

  // Hintergrund: gemalter Lichtfleck
  const bg = ctx.createRadialGradient(w * 0.62, h * 0.32, 10, w * 0.5, h * 0.5, w * 0.9);
  const warm = e.warm > 0 ? '#5c4a2c' : e.warm < 0 ? '#22384a' : '#2f4246';
  bg.addColorStop(0, warm);
  bg.addColorStop(1, '#0b1013');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  pinsel(ctx, w, h, akzent, 70, id.length * 13, 0.04);

  ctx.save();
  // Randlicht: Silhouette leicht versetzt in Akzentfarbe, dann dunkel drüber
  const zeichne = (farbe: string, dx: number) => {
    ctx.save();
    ctx.translate(dx, 0);
    ctx.fillStyle = farbe;
    ctx.strokeStyle = farbe;
    switch (id) {
      case 'quirl': {
        // Schwarm aus Käfer-Drohnen, formt ein Gesicht
        const rr = rng(7);
        for (let i = 0; i < 100; i++) {
          const a = rr() * Math.PI * 2;
          const d = Math.sqrt(rr()) * w * 0.3;
          const x = w / 2 + Math.cos(a) * d;
          const y = h * 0.46 + Math.sin(a) * d * 1.15 + (emo === 'besorgt' ? 10 : 0);
          ctx.beginPath();
          ctx.ellipse(x, y, 7, 5, a, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'stille': {
        ctx.globalAlpha = 0.9;
        kopfUndSchultern(ctx, w, h, 0);
        break;
      }
      default:
        kopfUndSchultern(ctx, w, h, e.neigung, id === 'bosco' ? 1.15 : id === 'dunmore' ? 0.95 : 1);
    }
    // Kostüm-Merkmale (1940er Retro-Sci-Fi)
    ctx.save();
    ctx.translate(w / 2, h * 0.42);
    ctx.rotate(e.neigung);
    if (id === 'ilka') {
      // Fliegerkappe + Schutzbrille auf der Stirn
      ctx.beginPath();
      ctx.ellipse(0, -w * 0.06, w * 0.165, w * 0.15, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(-w * 0.17, -w * 0.06, w * 0.06, w * 0.2); // Ohrenklappe
      ctx.fillRect(w * 0.11, -w * 0.06, w * 0.06, w * 0.2);
      ctx.beginPath();
      ctx.arc(-w * 0.06, -w * 0.12, w * 0.045, 0, Math.PI * 2);
      ctx.arc(w * 0.06, -w * 0.12, w * 0.045, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'bosco') {
      // Kopfhörer mit großen Muscheln, Schnauzbart-Bauch
      ctx.lineWidth = w * 0.035;
      ctx.beginPath();
      ctx.arc(0, -w * 0.02, w * 0.18, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-w * 0.17, w * 0.02, w * 0.05, w * 0.07, 0, 0, Math.PI * 2);
      ctx.ellipse(w * 0.17, w * 0.02, w * 0.05, w * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, w * 0.13, w * 0.13, w * 0.09, 0, 0, Math.PI); // Bart
      ctx.fill();
    } else if (id === 'odalys') {
      // Breitkrempiger Gärtnerhut mit Trieben
      ctx.beginPath();
      ctx.ellipse(0, -w * 0.11, w * 0.3, w * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -w * 0.15, w * 0.15, w * 0.09, 0, Math.PI, 0);
      ctx.fill();
      ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(w * (0.04 + i * 0.03), -w * 0.2);
        ctx.quadraticCurveTo(w * (0.1 + i * 0.04), -w * 0.32, w * (0.14 + i * 0.05), -w * (0.28 + r() * 0.06));
        ctx.stroke();
      }
    } else if (id === 'dunmore') {
      // Hoher Kragen, gescheiteltes Haar, Monokel-Glanz
      ctx.beginPath();
      ctx.ellipse(0, -w * 0.1, w * 0.155, w * 0.11, 0, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-w * 0.14, w * 0.2);
      ctx.lineTo(-w * 0.2, w * 0.36);
      ctx.lineTo(w * 0.2, w * 0.36);
      ctx.lineTo(w * 0.14, w * 0.2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  };

  ctx.globalAlpha = e.licht;
  zeichne(st.licht, 5);
  ctx.globalAlpha = 1;
  zeichne(st.haut, 0);
  ctx.restore();

  if (id === 'dunmore') {
    ctx.fillStyle = '#e8eef2';
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(w / 2 + w * 0.06, h * 0.41, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (id === 'quirl') {
    // leuchtende "Augen" im Schwarm
    ctx.fillStyle = akzent;
    const y = h * 0.42 + (emo === 'besorgt' ? 12 : 0);
    const s = emo === 'entschlossen' ? 5 : 8;
    ctx.fillRect(w / 2 - 34, y, 16, s);
    ctx.fillRect(w / 2 + 18, y, 16, s);
  }
  if (id === 'stille') {
    const rr = rng(3);
    for (let i = 0; i < 900; i++) {
      ctx.globalAlpha = rr() * 0.25;
      ctx.fillStyle = '#c9d2da';
      ctx.fillRect(rr() * w, rr() * h, 2, 1);
    }
    ctx.globalAlpha = 1;
  }

  pinsel(ctx, w, h, '#000000', 40, id.length * 31, 0.06);
  vignette(ctx, w, h, 0.65);

  // Platzhalter-Kennzeichnung
  ctx.font = '600 14px Georgia, serif';
  ctx.fillStyle = 'rgba(239,226,196,0.55)';
  ctx.textAlign = 'right';
  ctx.fillText(`PLATZHALTER · ${emo.toUpperCase()}`, w - 12, h - 12);
}

export function portraitPlatzhalter(scene: Phaser.Scene, key: string, figur: string, emo: Emotion, akzent: string) {
  const { tex, ctx } = canvas(scene, key, 360, 440);
  figurZeichnen(ctx, 360, 440, figur, emo, akzent);
  tex.refresh();
}

/** Ganzkörper-Spielfigur (Silhouette mit Randlicht), 72x144. */
export function spielfigurPlatzhalter(scene: Phaser.Scene, key: string, figur: string, akzent: string) {
  const w = 72, h = 144;
  const { tex, ctx } = canvas(scene, key, w, h);
  const male = (farbe: string, dx: number) => {
    ctx.fillStyle = farbe;
    ctx.save();
    ctx.translate(dx, 0);
    if (figur === 'quirl') {
      const r = rng(11);
      for (let i = 0; i < 60; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 30;
        ctx.beginPath();
        ctx.ellipse(w / 2 + Math.cos(a) * d, 80 + Math.sin(a) * d, 3.5, 2.5, a, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const breit = figur === 'bosco' ? 1.25 : 1;
      ctx.beginPath(); ctx.ellipse(w / 2, 22, 11, 13, 0, 0, Math.PI * 2); ctx.fill(); // Kopf
      ctx.beginPath(); // Rumpf (Mantel)
      ctx.moveTo(w / 2 - 14 * breit, 38);
      ctx.lineTo(w / 2 + 14 * breit, 38);
      ctx.lineTo(w / 2 + (figur === 'odalys' ? 22 : 17) * breit, 100);
      ctx.lineTo(w / 2 - (figur === 'odalys' ? 22 : 17) * breit, 100);
      ctx.fill();
      ctx.fillRect(w / 2 - 12, 98, 9, 42); // Beine
      ctx.fillRect(w / 2 + 3, 98, 9, 42);
      if (figur === 'ilka') { ctx.fillRect(w / 2 + 8, 40, 22, 6); } // Schal weht
      if (figur === 'odalys') { ctx.beginPath(); ctx.ellipse(w / 2, 12, 22, 4, 0, 0, Math.PI * 2); ctx.fill(); }
      if (figur === 'bosco') { ctx.beginPath(); ctx.arc(w / 2, 20, 15, Math.PI, 0); ctx.lineWidth = 4; ctx.strokeStyle = farbe; ctx.stroke(); }
    }
    ctx.restore();
  };
  male(akzent, 2);
  male('#0f1519', 0);
  tex.refresh();
}

// ------------------------------------------------------------ Hintergründe


interface Thema { innen: boolean; oben: string; mitte: string; unten: string; licht: string; deko: string }
const THEMEN: Record<string, Thema> = {
  frachter: { innen: true, oben: '#1a2024', mitte: '#222a2e', unten: '#14110e', licht: '#d9a441', deko: 'rohre' },
  markt: { innen: false, oben: '#1c1530', mitte: '#4a2d3a', unten: '#2a1c14', licht: '#ffcf70', deko: 'lampen' },
  eisgarten: { innen: false, oben: '#0a1a2a', mitte: '#2b5670', unten: '#9fc5d0', licht: '#bfe8f0', deko: 'eis' },
  funkraum: { innen: true, oben: '#10181c', mitte: '#18262b', unten: '#0b0f11', licht: '#7fe0b0', deko: 'pult' },
  sturm: { innen: false, oben: '#120a1e', mitte: '#2c2040', unten: '#0a0810', licht: '#c8b8ff', deko: 'sturm' },
  villa: { innen: true, oben: '#26201c', mitte: '#3a2e26', unten: '#1a1410', licht: '#f3d48a', deko: 'villa' },
  karte: { innen: true, oben: '#2a2418', mitte: '#3a3020', unten: '#1c160c', licht: '#efe2c4', deko: 'karte' },
  werft: { innen: false, oben: '#06080c', mitte: '#161c24', unten: '#0a0c10', licht: '#e07a4a', deko: 'werft' },
  bruecke: { innen: true, oben: '#14202a', mitte: '#1b2e3a', unten: '#0e0d0a', licht: '#d9a441', deko: 'bruecke' },
  herz: { innen: false, oben: '#050a10', mitte: '#103040', unten: '#050a10', licht: '#8fe8ff', deko: 'kristalle' },
  finale: { innen: false, oben: '#050810', mitte: '#1c2a44', unten: '#3a3020', licht: '#ffe2a0', deko: 'lichterkette' }
};

function themaZeichnen(ctx: Ctx, w: number, h: number, art: string, t: Thema) {
  const r = rng(art.length * 31 + art.charCodeAt(0));
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, t.oben); g.addColorStop(0.6, t.mitte); g.addColorStop(1, t.unten);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (!t.innen) sterne(ctx, w, h * 0.7, 500, art.length);
  const glut = (x: number, y: number, rad: number, a = 0.8) => {
    const q = ctx.createRadialGradient(x, y, 0, x, y, rad);
    q.addColorStop(0, t.licht + Math.round(a * 255).toString(16).padStart(2, '0')); q.addColorStop(1, t.licht + '00');
    ctx.fillStyle = q; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  switch (t.deko) {
    case 'rohre':
      for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(90,100,104,${0.3 + r() * 0.2})`; ctx.fillRect(0, h * (0.08 + i * 0.13), w, 14 + r() * 14); }
      for (let i = 0; i < 9; i++) { ctx.fillStyle = '#0c0f10'; ctx.fillRect(w * (0.05 + i * 0.11), h * 0.05, 40, h * 0.65); }
      for (let i = 0; i < 6; i++) { ctx.fillStyle = '#4a3a24'; ctx.fillRect(w * (0.1 + r() * 0.8), h * (0.5 + r() * 0.15), 90 + r() * 60, 70); }
      glut(w * 0.5, h * 0.12, 260, 0.35); break;
    case 'lampen':
      for (let n = 0; n < 4; n++) {
        ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.moveTo(0, h * (0.12 + n * 0.1)); ctx.quadraticCurveTo(w / 2, h * (0.28 + n * 0.1), w, h * (0.12 + n * 0.1)); ctx.stroke();
        for (let i = 0; i < 16; i++) { const tt = i / 15; glut(tt * w, h * (0.12 + n * 0.1) + Math.sin(tt * Math.PI) * h * 0.1, 36 + r() * 20, 0.9); }
      }
      for (let i = 0; i < 6; i++) { ctx.fillStyle = '#1a120e'; ctx.fillRect(w * (0.05 + i * 0.16), h * 0.55, w * 0.12, h * 0.2); ctx.fillStyle = 'rgba(255,190,100,.5)'; ctx.fillRect(w * (0.06 + i * 0.16), h * 0.58, w * 0.1, h * 0.04); }
      break;
    case 'eis':
      for (let i = 0; i < 22; i++) { const x = r() * w, hh = h * (0.15 + r() * 0.35); ctx.fillStyle = `rgba(190,232,240,${0.1 + r() * 0.25})`; ctx.beginPath(); ctx.moveTo(x - 20 - r() * 30, h * 0.8); ctx.lineTo(x, h * 0.8 - hh); ctx.lineTo(x + 20 + r() * 30, h * 0.8); ctx.fill(); }
      ctx.strokeStyle = 'rgba(190,232,240,.5)'; ctx.lineWidth = 3; ctx.strokeRect(w * 0.1, h * 0.2, w * 0.35, h * 0.55); ctx.strokeRect(w * 0.55, h * 0.25, w * 0.35, h * 0.5);
      ctx.fillStyle = 'rgba(120,170,90,.55)'; for (let i = 0; i < 12; i++) ctx.fillRect(w * (0.12 + i * 0.07), h * 0.7 - r() * 60, 8, 40 + r() * 60);
      break;
    case 'pult':
      for (let i = 0; i < 4; i++) { ctx.fillStyle = '#10181b'; ctx.fillRect(w * (0.05 + i * 0.24), h * 0.2, w * 0.2, h * 0.5); for (let j = 0; j < 12; j++) glut(w * (0.08 + i * 0.24 + (j % 4) * 0.045), h * (0.26 + Math.floor(j / 4) * 0.12), 16, 0.9); }
      break;
    case 'sturm':
      for (let i = 0; i < 90; i++) { ctx.strokeStyle = `rgba(200,184,255,${r() * 0.15})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r() * w, r() * h); ctx.lineTo(r() * w, r() * h); ctx.stroke(); }
      ctx.strokeStyle = t.licht; ctx.lineWidth = 3; ctx.beginPath(); let bx = w * 0.7, by = 0; ctx.moveTo(bx, by); while (by < h * 0.6) { bx += (r() - 0.5) * 120; by += 50 + r() * 40; ctx.lineTo(bx, by); } ctx.stroke(); glut(w * 0.7, h * 0.25, 300, 0.25);
      for (let i = 0; i < 12; i++) felsen(ctx, r() * w, h * (0.4 + r() * 0.4), 30 + r() * 30, 12 + r() * 12, i + 20);
      break;
    case 'villa':
      for (let i = 0; i < 4; i++) { ctx.fillStyle = '#0a1018'; ctx.fillRect(w * (0.08 + i * 0.23), h * 0.1, w * 0.12, h * 0.55); sterne(ctx, w, h, 80, i); ctx.fillStyle = 'rgba(243,212,138,.2)'; ctx.fillRect(w * (0.075 + i * 0.23), h * 0.08, 10, h * 0.6); }
      for (let i = 0; i < 3; i++) glut(w * (0.25 + i * 0.25), h * 0.1, 110, 0.7);
      ctx.fillStyle = '#4a1c20'; ctx.fillRect(0, h * 0.74, w, h * 0.26); break;
    case 'karte':
      ctx.strokeStyle = 'rgba(239,226,196,.18)'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(w * r(), h * r(), 60 + r() * 200, 0, 6.3); ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, h * 0.7, w, h * 0.3); glut(w * 0.5, h * 0.4, 400, 0.15); break;
    case 'werft':
      for (let i = 0; i < 5; i++) { ctx.fillStyle = '#080a0e'; ctx.beginPath(); const x = w * (0.1 + i * 0.2); ctx.moveTo(x - 90, h * 0.65); ctx.lineTo(x, h * (0.2 + r() * 0.2)); ctx.lineTo(x + 90, h * 0.65); ctx.fill(); }
      for (let i = 0; i < 30; i++) glut(r() * w, h * (0.5 + r() * 0.2), 14, 0.9);
      ctx.fillStyle = '#0a0c10'; ctx.fillRect(0, h * 0.72, w, h * 0.28); break;
    case 'bruecke':
      ctx.fillStyle = '#050a10'; ctx.fillRect(w * 0.1, h * 0.08, w * 0.8, h * 0.42); sterne(ctx, w, h * 0.5, 300, 4);
      ctx.strokeStyle = '#2a1d0f'; ctx.lineWidth = 12; ctx.strokeRect(w * 0.1, h * 0.08, w * 0.8, h * 0.42);
      ctx.fillStyle = '#2b1e14'; ctx.fillRect(w * 0.3, h * 0.55, w * 0.4, h * 0.14); glut(w * 0.5, h * 0.58, 160, 0.5); break;
    case 'kristalle':
      for (let i = 0; i < 28; i++) { const x = r() * w, hh = h * (0.1 + r() * 0.4); ctx.fillStyle = `rgba(143,232,255,${0.12 + r() * 0.3})`; ctx.beginPath(); ctx.moveTo(x - 16, h); ctx.lineTo(x, h - hh); ctx.lineTo(x + 16, h); ctx.fill(); if (i % 4 === 0) glut(x, h - hh, 70, 0.4); }
      glut(w / 2, h * 0.42, 260, 0.6); break;
    case 'lichterkette':
      for (let i = 0; i < 16; i++) { const t2 = i / 15; const x = t2 * w, y = h * (0.62 - Math.sin(t2 * Math.PI) * 0.22); felsen(ctx, x, y, 44, 16, i + 7); leuchtturm(ctx, x, y - 10, 1.1, true); }
      break;
  }
  pinsel(ctx, w, h, '#000000', 120, art.length * 7, 0.04);
  vignette(ctx, w, h, 0.7);
}

export function hintergrundPlatzhalter(scene: Phaser.Scene, key: string, art: string, w = 1600, h = 900) {
  const { tex, ctx } = canvas(scene, key, w, h);
  const himmel = ctx.createLinearGradient(0, 0, 0, h);
  if (THEMEN[art]) { themaZeichnen(ctx, w, h, art, THEMEN[art]); tex.refresh(); return; }

  if (art === 'halle' || art === 'turmspitze') {
    himmel.addColorStop(0, '#1a2328');
    himmel.addColorStop(1, '#0c1114');
    ctx.fillStyle = himmel;
    ctx.fillRect(0, 0, w, h);
    // Steinquader
    const r = rng(art.length);
    for (let y = 0; y < h * 0.8; y += 46) {
      for (let x = (y / 46) % 2 ? -40 : 0; x < w; x += 92) {
        ctx.fillStyle = `rgba(${60 + r() * 20},${70 + r() * 20},${72 + r() * 18},${0.25 + r() * 0.15})`;
        ctx.fillRect(x + 2, y + 2, 88, 42);
      }
    }
    // hohe Bogenfenster mit Sternen
    for (let i = 0; i < 3; i++) {
      const fx = w * (0.22 + i * 0.28), fw = w * 0.1, fy = h * 0.12, fh = h * 0.4;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(fx - fw / 2, fy + fh);
      ctx.lineTo(fx - fw / 2, fy + fw / 2);
      ctx.arc(fx, fy + fw / 2, fw / 2, Math.PI, 0);
      ctx.lineTo(fx + fw / 2, fy + fh);
      ctx.closePath();
      ctx.fillStyle = '#0a1a24';
      ctx.fill();
      ctx.clip();
      sterne(ctx, w, h, 300, i + 5);
      ctx.restore();
    }
    // Boden
    const boden = ctx.createLinearGradient(0, h * 0.72, 0, h);
    boden.addColorStop(0, '#2a2620');
    boden.addColorStop(1, '#14120f');
    ctx.fillStyle = boden;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    if (art === 'turmspitze') {
      // die große Linse
      const g = ctx.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h * 0.45, h * 0.32);
      g.addColorStop(0, 'rgba(255,230,160,0.55)');
      g.addColorStop(0.6, 'rgba(217,164,65,0.18)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(243,212,138,0.6)';
      for (let i = 1; i <= 5; i++) {
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(w / 2, h * 0.45, i * 34, i * 40, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // abgezogenes Licht: graue Schlieren an den Wänden
      pinsel(ctx, w, h * 0.7, '#8a949a', 160, 42, 0.05);
    }
  } else {
    // offener Himmel: Deck oder Menü
    himmel.addColorStop(0, '#060b10');
    himmel.addColorStop(0.55, '#14303a');
    himmel.addColorStop(1, '#3a3428');
    ctx.fillStyle = himmel;
    ctx.fillRect(0, 0, w, h);
    sterne(ctx, w, h * 0.8, 900, 1);
    // Sternenströmung (Nebelband)
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = '#9fc5c0';
    for (let i = 0; i < 40; i++) {
      ctx.lineWidth = 8 + i;
      ctx.beginPath();
      ctx.moveTo(-50, h * 0.55 - i * 3);
      ctx.bezierCurveTo(w * 0.3, h * 0.2, w * 0.6, h * 0.5, w + 50, h * 0.15 + i * 2);
      ctx.stroke();
      ctx.globalAlpha *= 0.93;
    }
    ctx.restore();
    // Kette der Treibinseln mit Leuchttürmen (einige erloschen)
    const r = rng(art === 'menue' ? 99 : 5);
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const x = t * w * 1.05 - 20;
      const y = h * (0.62 - Math.sin(t * Math.PI) * 0.22) + r() * 40;
      const s = 0.5 + (1 - Math.abs(t - 0.5)) * 1.2;
      felsen(ctx, x, y, 40 * s, 16 * s, i + 3);
      leuchtturm(ctx, x, y - 10 * s, s, r() > 0.45 && i !== 7);
    }
    pinsel(ctx, w, h, '#d9a441', 60, 9, 0.025);
    if (art === 'deck') {
      // Reling und Planken der Nachtigall
      const pl = ctx.createLinearGradient(0, h * 0.78, 0, h);
      pl.addColorStop(0, '#4a3322');
      pl.addColorStop(1, '#1d140d');
      ctx.fillStyle = pl;
      ctx.fillRect(0, h * 0.8, w, h * 0.2);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      for (let x = 0; x < w; x += 70) {
        ctx.beginPath();
        ctx.moveTo(x, h * 0.8);
        ctx.lineTo(x - 120, h);
        ctx.stroke();
      }
      ctx.fillStyle = '#2b1e14';
      ctx.fillRect(0, h * 0.72, w, 14);
      for (let x = 20; x < w; x += 80) ctx.fillRect(x, h * 0.72, 8, h * 0.08);
      ctx.fillStyle = 'rgba(217,164,65,0.6)';
      ctx.fillRect(0, h * 0.72, w, 2);
    }
  }
  pinsel(ctx, w, h, '#000000', 120, art.length * 7, 0.04);
  vignette(ctx, w, h, 0.7);
  tex.refresh();
}

/** Kleines Prisma-Icon und weiche Lichtpartikel. */
export function kleinteile(scene: Phaser.Scene) {
  if (!scene.textures.exists('prisma')) {
    const { tex, ctx } = canvas(scene, 'prisma', 48, 48);
    const g = ctx.createLinearGradient(0, 0, 48, 48);
    g.addColorStop(0, '#fff6d8');
    g.addColorStop(0.5, '#f3d48a');
    g.addColorStop(1, '#8fd0e0');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(24, 3); ctx.lineTo(44, 24); ctx.lineTo(24, 45); ctx.lineTo(4, 24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    tex.refresh();
  }
  if (!scene.textures.exists('funke')) {
    const { tex, ctx } = canvas(scene, 'funke', 32, 32);
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,240,200,1)');
    g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    tex.refresh();
  }
}
