// Produktkatalog (Anzeige). Preise und Stripe-Price-IDs sind maßgeblich serverseitig hinterlegt.
export interface Produkt {
  id: string;
  titel: string;
  beschreibung: string;
  preisAnzeige: string;
  art: 'episoden' | 'kosmetik' | 'unterstuetzer';
  episoden?: string[];
}

export const PRODUKTE: Produkt[] = [
  { id: 'pack_ep03_06', titel: 'Paket I – Episoden 3–6', beschreibung: 'Markt, Eisgärten, Funkecho, Schwarmsturm.', preisAnzeige: '4,99 €', art: 'episoden', episoden: ['ep03', 'ep04', 'ep05', 'ep06'] },
  { id: 'pack_ep07_09', titel: 'Paket II – Episoden 7–9', beschreibung: 'Der Konsul, die Rückwärtskarte, die Dunkelwerft.', preisAnzeige: '3,99 €', art: 'episoden', episoden: ['ep07', 'ep08', 'ep09'] },
  { id: 'pack_ep10_12', titel: 'Paket III – Episoden 10–12', beschreibung: 'Verrat, das Herz des Gürtels, das letzte Licht.', preisAnzeige: '3,99 €', art: 'episoden', episoden: ['ep10', 'ep11', 'ep12'] },
  { id: 'kosm_schiffsfarben', titel: 'Schiffsfarben', beschreibung: 'Rostrot, Nachtblau und Perlmutt für die Nachtigall.', preisAnzeige: '1,49 €', art: 'kosmetik' },
  { id: 'kosm_outfits', titel: 'Crew-Outfits', beschreibung: 'Ausgehuniformen für die ganze Crew. Rein optisch.', preisAnzeige: '1,99 €', art: 'kosmetik' },
  { id: 'kosm_soundtrack', titel: 'Soundtrack-Pack', beschreibung: 'Die Musik des Treibgürtels zum Anhören im Menü.', preisAnzeige: '2,49 €', art: 'kosmetik' },
  { id: 'unterstuetzer', titel: 'Unterstützer-Pack', beschreibung: 'Ein Dankeschön an das Team. Enthält ein Wimpel-Abzeichen im Menü, keine Spielvorteile.', preisAnzeige: '5,00 €', art: 'unterstuetzer' }
];

export const SCHIFFSFARBEN: Record<string, { name: string; rumpf: number; segel: number; produkt?: string }> = {
  messing: { name: 'Messing (Standard)', rumpf: 0x5a3d26, segel: 0xefe2c4 },
  rostrot: { name: 'Rostrot', rumpf: 0x6e2a1f, segel: 0xe9c9a8, produkt: 'kosm_schiffsfarben' },
  nachtblau: { name: 'Nachtblau', rumpf: 0x1f2c45, segel: 0xc8d3e6, produkt: 'kosm_schiffsfarben' },
  perlmutt: { name: 'Perlmutt', rumpf: 0x6d6a72, segel: 0xf5efe6, produkt: 'kosm_schiffsfarben' }
};
