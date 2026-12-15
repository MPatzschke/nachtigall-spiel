import { CONFIG } from '../core/config';
import { backend } from '../core/BackendClient';
import { Entitlements } from '../core/Entitlements';
import { PRODUKTE, SCHIFFSFARBEN } from '../core/Products';
import { SaveManager } from '../core/SaveManager';

/** DOM-Overlays für Shop, Einstellungen und Rückfragen (barrierearm, echte Formularelemente). */
const root = () => document.getElementById('overlay')!;

function oeffne(html: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'ov-hintergrund';
  el.innerHTML = `<div class="ov-tafel" role="dialog" aria-modal="true">${html}</div>`;
  root().appendChild(el);
  return el;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function frage(titel: string, text: string, ja: string, nein: string): Promise<boolean | null> {
  return new Promise((res) => {
    const el = oeffne(`<h2>${esc(titel)}</h2><p>${esc(text)}</p>
      <div class="ov-reihe"><button class="ov-knopf" data-a="ja">${esc(ja)}</button><button class="ov-knopf zweit" data-a="nein">${esc(nein)}</button></div>`);
    el.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement).dataset.a;
      if (a) { el.remove(); res(a === 'ja'); }
      else if (e.target === el) { el.remove(); res(null); }
    });
  });
}

export function zeigeShop(nachSchliessen?: () => void) {
  if (CONFIG.testBuild) {
    void frage('Kommt später', 'Das ist eine Testversion. Weitere Episoden erscheinen später, ein Kauf ist hier nicht möglich.', 'OK', 'Schließen').then(() => nachSchliessen?.());
    return;
  }
  const produkte = PRODUKTE.map((p) => {
    const hat = Entitlements.besitzt(p.id);
    return `<li class="ov-produkt">
      <div><strong>${esc(p.titel)}</strong><br><small>${esc(p.beschreibung)}</small></div>
      <button class="ov-knopf" data-kauf="${p.id}" ${hat ? 'disabled' : ''}>${hat ? 'Gekauft ✓' : esc(p.preisAnzeige)}</button>
    </li>`;
  }).join('');
  const el = oeffne(`
    <h2>Laden der Nachtigall</h2>
    <p class="ov-klein">Episoden 1 und 2 sind gratis. Alles Weitere sind <b>Einmalkäufe</b> ohne Abo, ohne Lootboxen, ohne Spielvorteile.
      Preise inkl. MwSt.</p>
    <ul class="ov-liste">${produkte}</ul>
    <label class="ov-check"><input type="checkbox" id="ov-verzicht">
      Ich stimme ausdrücklich zu, dass mit der Bereitstellung der digitalen Inhalte vor Ablauf der Widerrufsfrist begonnen wird.
      Mir ist bekannt, dass ich dadurch mein <a href="legal/widerruf.html" target="_blank" rel="noopener">Widerrufsrecht</a> verliere.</label>
    <p class="ov-klein">Mit dem Kauf gelten die <a href="legal/agb.html" target="_blank" rel="noopener">AGB</a>.
      Die Zahlung erfolgt über Stripe; siehe <a href="legal/datenschutz.html" target="_blank" rel="noopener">Datenschutz</a>.
      Minderjährige bitte nur mit Erlaubnis der Eltern kaufen.</p>
    <p class="ov-hinweis" id="ov-meldung" role="status"></p>
    <div class="ov-reihe">
      <button class="ov-knopf zweit" data-a="wiederherstellen">Käufe wiederherstellen</button>
      <button class="ov-knopf zweit" data-a="zu">Schließen</button>
    </div>`);
  const meldung = el.querySelector('#ov-meldung') as HTMLElement;
  el.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement;
    if (t === el || t.dataset.a === 'zu') { el.remove(); nachSchliessen?.(); return; }
    if (t.dataset.a === 'wiederherstellen') {
      await Entitlements.aktualisieren();
      meldung.textContent = backend.online ? 'Käufe wurden mit dem Server abgeglichen.' : 'Offline-Modus: kein Server konfiguriert.';
      return;
    }
    const produkt = t.dataset.kauf;
    if (!produkt) return;
    const verzicht = (el.querySelector('#ov-verzicht') as HTMLInputElement).checked;
    if (!verzicht) { meldung.textContent = 'Bitte bestätige zuerst den Hinweis zum Widerrufsrecht.'; return; }
    if (!backend.online) {
      meldung.textContent = 'Kein Zahlungsserver konfiguriert (VITE_API_BASE). In dieser Prototyp-Version ist der Kauf deaktiviert.';
      return;
    }
    meldung.textContent = 'Weiterleitung zu Stripe …';
    const url = await backend.checkout(SaveManager.data.spielerId, produkt, verzicht);
    if (url) location.href = url;
    else meldung.textContent = 'Der Kauf konnte nicht gestartet werden. Bitte später erneut versuchen.';
  });
}

export function zeigeEinstellungen(nachSchliessen?: () => void) {
  const d = SaveManager.data;
  const farben = Object.entries(SCHIFFSFARBEN).map(([id, f]) => {
    const frei = !f.produkt || Entitlements.besitzt(f.produkt);
    return `<option value="${id}" ${d.kosmetik.schiffsfarbe === id ? 'selected' : ''} ${frei ? '' : 'disabled'}>${esc(f.name)}${frei ? '' : ' (Kosmetik-Paket)'}</option>`;
  }).join('');
  const el = oeffne(`
    <h2>Einstellungen</h2>
    <label class="ov-feld">Ton <input type="checkbox" id="e-ton" ${d.einstellungen.ton ? 'checked' : ''}></label>
    <label class="ov-feld">Textgeschwindigkeit
      <select id="e-tempo"><option value="0.6">langsam</option><option value="1">normal</option><option value="2">schnell</option></select></label>
    <label class="ov-feld">Schiffsfarbe <select id="e-farbe">${farben}</select></label>
    <p class="ov-klein">Spieler-ID (für Kaufwiederherstellung): <code>${esc(d.spielerId)}</code></p>
    <div class="ov-reihe">
      <button class="ov-knopf zweit" data-a="reset">Fortschritt zurücksetzen</button>
      <button class="ov-knopf" data-a="zu">Fertig</button>
    </div>`);
  (el.querySelector('#e-tempo') as HTMLSelectElement).value = String(d.einstellungen.textTempo);
  el.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement;
    if (t.dataset.a === 'reset') {
      el.remove();
      if (await frage('Fortschritt zurücksetzen?', 'Wirklich den gesamten Spielfortschritt löschen? Käufe bleiben erhalten.', 'Löschen', 'Abbrechen')) {
        const k = d.berechtigungen;
        SaveManager.zuruecksetzen();
        SaveManager.data.berechtigungen = k;
        SaveManager.speichern();
      }
      nachSchliessen?.();
      return;
    }
    if (t === el || t.dataset.a === 'zu') {
      d.einstellungen.ton = (el.querySelector('#e-ton') as HTMLInputElement).checked;
      d.einstellungen.textTempo = Number((el.querySelector('#e-tempo') as HTMLSelectElement).value);
      d.kosmetik.schiffsfarbe = (el.querySelector('#e-farbe') as HTMLSelectElement).value;
      SaveManager.speichern();
      el.remove();
      nachSchliessen?.();
    }
  });
}

/** Rückkehr von Stripe (?kauf=erfolg): Berechtigungen beim Server nachladen. */
export function pruefeKaufRueckkehr() {
  const p = new URLSearchParams(location.search);
  const k = p.get('kauf');
  if (!k) return;
  history.replaceState(null, '', location.pathname);
  if (k === 'erfolg') {
    // Webhook kann einige Sekunden brauchen: kurz nachfragen
    let versuche = 0;
    const t = setInterval(async () => {
      await Entitlements.aktualisieren();
      if (++versuche > 5) clearInterval(t);
    }, 2000);
    void frage('Danke für deinen Kauf!', 'Sobald die Zahlung bestätigt ist, werden die Inhalte freigeschaltet. Das dauert meist nur wenige Sekunden.', 'Prima', 'Schließen');
  } else if (k === 'abbruch') {
    void frage('Kauf abgebrochen', 'Es wurde nichts berechnet.', 'OK', 'Schließen');
  }
}
