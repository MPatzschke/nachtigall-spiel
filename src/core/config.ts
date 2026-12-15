// Zentrale, über .env konfigurierbare Einstellungen.
export const CONFIG = {
  apiBase: (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') || '',
  /** Testversion: kein Shop, keine Käufe, Hinweis und Feedback-Link. Standard: an (VITE_TEST_BUILD=0 schaltet aus). */
  testBuild: (import.meta.env.VITE_TEST_BUILD as string | undefined) !== '0',
  feedbackUrl: (import.meta.env.VITE_FEEDBACK_URL as string | undefined) || 'https://github.com/MPatzschke/nachtigall-spiel/issues/new',
  assetConfig: (import.meta.env.VITE_ASSET_CONFIG as string | undefined) || 'assets/assets.json',
  episodenKatalog: 'episodes/index.json',
  episodenOrdner: 'episodes/',
  saveKey: 'nachtigall.save.v1',
  fonts: {
    serif: '"Georgia", "Palatino Linotype", "Book Antiqua", serif',
    mono: '"Courier New", Courier, monospace'
  },
  farben: {
    nacht: 0x0d1418,
    tinte: 0x16222a,
    messing: 0xd9a441,
    messingHell: 0xf3d48a,
    pergament: 0xefe2c4,
    rost: 0xa4553a,
    teal: 0x2f5e63,
    stille: 0x5b6470
  },
  crewReihenfolge: ['ilka', 'bosco', 'quirl', 'odalys'] as const
};

export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
