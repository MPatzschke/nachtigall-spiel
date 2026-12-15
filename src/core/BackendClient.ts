import { CONFIG } from './config';
import type { SaveData } from './SaveManager';

/**
 * Dünne Schicht zum optionalen Backend (siehe /server).
 * Ohne VITE_API_BASE läuft alles offline über localStorage.
 */
class BackendClientImpl {
  get online() {
    return CONFIG.apiBase !== '';
  }

  private async req<T>(pfad: string, init?: RequestInit): Promise<T | null> {
    if (!this.online) return null;
    try {
      const r = await fetch(CONFIG.apiBase + pfad, {
        ...init,
        headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) }
      });
      if (!r.ok) return null;
      return (await r.json()) as T;
    } catch {
      return null;
    }
  }

  private timer: number | undefined;
  /** Entprellt: schickt den Stand höchstens alle 3 s. */
  speichereStand(data: SaveData) {
    if (!this.online) return;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      void this.req(`/api/save/${encodeURIComponent(data.spielerId)}`, { method: 'PUT', body: JSON.stringify(data) });
    }, 3000);
  }

  ladeStand(spielerId: string) {
    return this.req<SaveData>(`/api/save/${encodeURIComponent(spielerId)}`);
  }

  async berechtigungen(spielerId: string): Promise<string[] | null> {
    const r = await this.req<{ produkte: string[] }>(`/api/entitlements/${encodeURIComponent(spielerId)}`);
    return r?.produkte ?? null;
  }

  /** Erstellt eine Stripe-Checkout-Session auf dem Server und gibt die Weiterleitungs-URL zurück. */
  async checkout(spielerId: string, produkt: string, verzichtBestaetigt: boolean): Promise<string | null> {
    const r = await this.req<{ url: string }>('/api/checkout', {
      method: 'POST',
      body: JSON.stringify({ spielerId, produkt, verzichtBestaetigt })
    });
    return r?.url ?? null;
  }
}

export const backend = new BackendClientImpl();
