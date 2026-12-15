import { CONFIG } from './config';
import { SaveManager } from './SaveManager';
import { backend } from './BackendClient';
import { PRODUKTE } from './Products';
import type { Katalog, KatalogEintrag } from './types';

/**
 * Freischaltlogik. Käufe werden NUR serverseitig (Stripe-Webhook) bestätigt;
 * der Client cached die Liste lediglich für den Offline-Fall.
 */
export const Entitlements = {
  async aktualisieren() {
    const p = await backend.berechtigungen(SaveManager.data.spielerId);
    if (p) {
      SaveManager.data.berechtigungen = p;
      SaveManager.speichern();
    }
  },

  besitzt(produkt: string) {
    // Dev-Hilfe: ?alles=1 schaltet lokal alles frei (nur im Dev-Server)
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('alles')) return true;
    return SaveManager.data.berechtigungen.includes(produkt);
  },

  paketGekauft(katalog: Katalog, ep: KatalogEintrag) {
    if (ep.paket === 'gratis' || CONFIG.testBuild) return true; // Testversion: alles frei, keine Käufe
    const produkt = katalog.pakete[ep.paket]?.produkt;
    return !!produkt && this.besitzt(produkt);
  },

  /** Reihenfolge: eine Folge ist spielbar, wenn die vorige abgeschlossen ist. */
  vorgaengerFertig(katalog: Katalog, ep: KatalogEintrag) {
    const i = katalog.episoden.findIndex((e) => e.id === ep.id);
    if (i <= 0) return true;
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('alles')) return true;
    return SaveManager.lese(katalog.episoden[i - 1].id).abgeschlossen;
  },

  produktFuer(katalog: Katalog, ep: KatalogEintrag) {
    const id = katalog.pakete[ep.paket]?.produkt;
    return PRODUKTE.find((p) => p.id === id);
  }
};
