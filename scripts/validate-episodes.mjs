// Prüft alle Episoden-JSONs gegen Katalog und Stilregeln: node scripts/validate-episodes.mjs
import { readFileSync, existsSync } from 'node:fs';
const dir = 'public/episodes/';
const kat = JSON.parse(readFileSync(dir + 'index.json', 'utf8'));
const typen = ['bruecke', 'pflanze', 'code', 'linse', 'auswahl', 'reihenfolge', 'schleichen', 'feilschen', 'chiffre', 'schwarm', 'karte', 'takt', 'team', 'schloss', 'kartenwahl'];
const crew = { Ilka: 'Ilka', Bosco: 'Bosco', Quirl: 'Quirl', Odalys: 'Odalys' };
let fehlerGesamt = 0;
for (const e of kat.episoden) {
  if (!existsSync(dir + e.datei)) { console.log(`– ${e.id}: ${e.datei} fehlt (wird als „in Arbeit“ angezeigt)`); continue; }
  const ep = JSON.parse(readFileSync(dir + e.datei, 'utf8'));
  const f = [], w = [];
  const ids = new Set(ep.szenen.map((s) => s.id));
  if (ep.id !== e.id) f.push(`id "${ep.id}" ≠ Katalog "${e.id}"`);
  if (ep.szenen.length !== 4) w.push(`${ep.szenen.length} Szenen (Stilregel: 4)`);
  const figuren = new Set(); let wahlen = 0, bonus = 0, cliff = false;
  for (const s of ep.szenen) {
    if (s.folge && !ids.has(s.folge)) f.push(`${s.id}: folge "${s.folge}" unbekannt`);
    for (const r of s.raetsel ?? []) {
      figuren.add(r.figur);
      if (!typen.includes(r.typ)) w.push(`${s.id}: Rätseltyp "${r.typ}" nicht registriert (wird erzählt übersprungen)`);
    }
    for (const x of s.wahl ?? []) {
      wahlen++; if (x.bonus) { bonus++; if (!ep.boni?.[x.bonus]) f.push(`Bonus "${x.bonus}" fehlt in boni`); }
      if (!ids.has(x.folge)) f.push(`${s.id}: Wahl-Folge "${x.folge}" unbekannt`);
    }
    if (s.cliffhanger) cliff = true;
    for (const z of s.zeilen) if (/^(Unbekannt|Stille)/.test(z.sprecher) && z.text.split(/\s+/).filter((t) => t.replace(/[.…]/g, '')).length > 1) w.push(`Die Stille spricht nur in Ein-Wort-Fragmenten: "${z.text}"`);
  }
  for (const c of Object.values(crew)) if (![...figuren].some((x) => x.startsWith(c))) w.push(`kein Rätsel für ${c}`);
  if (!wahlen || !bonus) w.push('keine Wahl mit Bonus');
  if (!cliff) w.push('kein Cliffhanger');
  fehlerGesamt += f.length;
  console.log(`${f.length ? '✗' : '✓'} ${e.id} ${ep.titel}`);
  f.forEach((x) => console.log('   FEHLER:', x)); w.forEach((x) => console.log('   Hinweis:', x));
}
process.exit(fehlerGesamt ? 1 : 0);
