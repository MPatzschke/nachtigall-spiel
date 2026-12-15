import express from 'express';
import cors from 'cors';
import Stripe from 'stripe';
import { dateiStore } from './store.js';

const env = process.env;
const PORT = Number(env.PORT ?? 8787);
const CLIENT_URL = env.CLIENT_URL ?? 'http://localhost:5173/';
const store = dateiStore(env.DATA_DIR ?? './data');
const stripe = env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY) : null;

// Gültige Produkte. Der Preis kommt ausschließlich aus der Stripe-Price-ID (nie vom Client).
const PRODUKTE = ['pack_ep03_06', 'pack_ep07_09', 'pack_ep10_12', 'kosm_schiffsfarben', 'kosm_outfits', 'kosm_soundtrack', 'unterstuetzer'];
const preisId = (p: string) => env[`PRICE_${p}`];
const gueltigeId = (id: unknown): id is string => typeof id === 'string' && /^[\w-]{8,64}$/.test(id);

const app = express();
app.use(cors({ origin: (env.CLIENT_ORIGIN ?? 'http://localhost:5173').split(',') }));

// --- Stripe-Webhook: braucht den ROHEN Body zur Signaturprüfung, daher vor express.json() ---
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe || !env.STRIPE_WEBHOOK_SECRET) return res.status(503).send('Stripe nicht konfiguriert');
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'] as string, env.STRIPE_WEBHOOK_SECRET);
  } catch (e) {
    return res.status(400).send(`Signatur ungültig: ${(e as Error).message}`);
  }
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const s = event.data.object as Stripe.Checkout.Session;
    const { spielerId, produkt } = s.metadata ?? {};
    if (s.payment_status === 'paid' && gueltigeId(spielerId) && produkt && PRODUKTE.includes(produkt)) {
      await store.gewaehre(spielerId, produkt, s.id);
      console.log(`[Kauf] ${produkt} für ${spielerId}`);
    }
  }
  res.json({ erhalten: true });
});

app.use(express.json({ limit: '200kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, stripe: !!stripe }));

app.post('/api/checkout', async (req, res) => {
  const { spielerId, produkt, verzichtBestaetigt } = req.body ?? {};
  if (!stripe) return res.status(503).json({ fehler: 'Zahlung nicht konfiguriert' });
  if (!gueltigeId(spielerId) || !PRODUKTE.includes(produkt)) return res.status(400).json({ fehler: 'Ungültige Anfrage' });
  if (verzichtBestaetigt !== true) return res.status(400).json({ fehler: 'Zustimmung zum vorzeitigen Beginn fehlt' });
  const price = preisId(produkt);
  if (!price) return res.status(500).json({ fehler: `Kein Preis für ${produkt}` });
  if ((await store.berechtigungen(spielerId)).includes(produkt)) return res.status(409).json({ fehler: 'Bereits gekauft' });

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{ price, quantity: 1 }],
    client_reference_id: spielerId,
    metadata: { spielerId, produkt, verzicht_widerruf: new Date().toISOString() },
    success_url: `${CLIENT_URL}?kauf=erfolg`,
    cancel_url: `${CLIENT_URL}?kauf=abbruch`,
    locale: 'de',
    automatic_tax: { enabled: env.STRIPE_AUTOMATIC_TAX === '1' }
  });
  res.json({ url: session.url });
});

app.get('/api/entitlements/:id', async (req, res) => {
  if (!gueltigeId(req.params.id)) return res.status(400).end();
  res.json({ produkte: await store.berechtigungen(req.params.id) });
});

app.get('/api/save/:id', async (req, res) => {
  if (!gueltigeId(req.params.id)) return res.status(400).end();
  const s = await store.ladeStand(req.params.id);
  return s ? res.json(s) : res.status(404).end();
});

app.put('/api/save/:id', async (req, res) => {
  if (!gueltigeId(req.params.id)) return res.status(400).end();
  // Berechtigungen im Stand werden ignoriert: maßgeblich ist allein die Kaufliste
  const { berechtigungen: _ignoriert, ...stand } = req.body ?? {};
  await store.speichereStand(req.params.id, stand);
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`Nachtigall-Server auf http://localhost:${PORT} (Stripe ${stripe ? 'aktiv' : 'aus'})`));
