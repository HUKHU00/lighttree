import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import Stripe from 'stripe';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const SESSION_HMAC_SECRET =
  process.env.STRIPE_WEBHOOK_SECRET ||
  process.env.STRIPE_SECRET_KEY ||
  crypto.randomBytes(32).toString('hex');

const AUTHORITATIVE_TIERS: Record<
  string,
  { name: string; priceCents: number; priceUsd: number }
> = {
  christmas_light: { name: 'Christmas Light', priceCents: 199, priceUsd: 1.99 },
  golden_star: { name: 'Golden Star', priceCents: 399, priceUsd: 3.99 },
  top_star: { name: 'Top Tree Star', priceCents: 1000, priceUsd: 10 },
  business_light: { name: 'Business Light', priceCents: 5000, priceUsd: 50 },
  corporate_sponsor: {
    name: 'Corporate Sponsor',
    priceCents: 10000,
    priceUsd: 100,
  },
  founders_circle: { name: 'Founders Circle', priceCents: 20000, priceUsd: 200 },
  legacy_elite: { name: 'Legacy Elite', priceCents: 30000, priceUsd: 300 },
};

function isValidStripeSecretFormat(key: string): boolean {
  return /^(sk|rk)_(test|live)_[A-Za-z0-9_]{10,}$/.test(key);
}

const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim() || '';
const hasValidStripeKeyFormat = isValidStripeSecretFormat(stripeSecret);
const stripeClient = hasValidStripeKeyFormat ? new Stripe(stripeSecret) : null;
let stripeAuthRejected = false;

function resolveSafeOrigin(req: Request): string {
  const configuredAppUrl = process.env.APP_URL?.trim();
  if (configuredAppUrl && configuredAppUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(configuredAppUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // Fallback to request host
    }
  }
  const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const proto = forwardedProto === 'https' ? 'https' : req.protocol || 'http';
  const host = req.get('x-forwarded-host')?.split(',')[0]?.trim() || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function signTestSession(payload: {
  id: string;
  tierId: string;
  amountUsd: number;
  issuedAt: number;
}): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_HMAC_SECRET)
    .update(encoded)
    .digest('base64url');
  return `test_sess_${encoded}.${sig}`;
}

function verifyTestSession(
  token: string,
): { id: string; tierId: string; amountUsd: number; issuedAt: number } | null {
  if (!token.startsWith('test_sess_')) return null;
  const raw = token.slice('test_sess_'.length);
  const parts = raw.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_HMAC_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (
      decoded &&
      typeof decoded.id === 'string' &&
      typeof decoded.tierId === 'string' &&
      typeof decoded.amountUsd === 'number'
    ) {
      return decoded;
    }
    return null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/stripe/status', (_req: Request, res: Response) => {
    const liveActive = Boolean(stripeClient) && !stripeAuthRejected;
    res.json({
      stripeConfigured: liveActive,
      mode: liveActive ? 'live_checkout' : 'test_mode',
      notice:
        !liveActive && stripeSecret
          ? 'Preview test mode active: configured STRIPE_SECRET_KEY is invalid. Set a valid sk_test_ or sk_live_ key in Secrets for live billing.'
          : null,
    });
  });

  app.post('/api/stripe/create-checkout-session', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const tierId = typeof body.tierId === 'string' ? body.tierId : '';
      const authorName = typeof body.authorName === 'string' ? body.authorName.trim() : '';
      const country = typeof body.country === 'string' ? body.country.trim() : '';
      const wishMessage = typeof body.wishMessage === 'string' ? body.wishMessage.trim() : '';
      const businessName =
        typeof body.businessName === 'string' ? body.businessName.trim() : '';
      const websiteUrl = typeof body.websiteUrl === 'string' ? body.websiteUrl.trim() : '';

      const tier = AUTHORITATIVE_TIERS[tierId];
      if (!tier) {
        res.status(400).json({ error: 'Invalid legacy tier selected.' });
        return;
      }
      if (authorName.length < 2 || authorName.length > 60) {
        res.status(400).json({ error: 'Author name must be 2 to 60 characters.' });
        return;
      }
      if (country.length < 2 || country.length > 60) {
        res.status(400).json({ error: 'Country must be 2 to 60 characters.' });
        return;
      }
      if (wishMessage.length < 4 || wishMessage.length > 240) {
        res.status(400).json({ error: 'Wish message must be 4 to 240 characters.' });
        return;
      }

      let fallbackNotice: string | null =
        !hasValidStripeKeyFormat && stripeSecret
          ? 'Preview test mode active: configured STRIPE_SECRET_KEY is not a valid Stripe secret key (expected sk_test_... or sk_live_...).'
          : stripeAuthRejected
            ? 'Preview test mode active: configured STRIPE_SECRET_KEY was rejected by Stripe.'
            : null;

      if (stripeClient && !stripeAuthRejected) {
        try {
          const origin = resolveSafeOrigin(req);
          const session = await stripeClient.checkout.sessions.create({
            mode: 'payment',
            line_items: [
              {
                price_data: {
                  currency: 'usd',
                  product_data: {
                    name: `Light The World Tree — ${tier.name}`,
                    description: `${authorName} (${country})`,
                  },
                  unit_amount: tier.priceCents,
                },
                quantity: 1,
              },
            ],
            metadata: {
              tierId,
              authorName: authorName.slice(0, 60),
              country: country.slice(0, 60),
              businessName: businessName.slice(0, 80),
              websiteUrl: websiteUrl.slice(0, 200),
            },
            success_url: `${origin}/?stripe_session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/?stripe_cancelled=1`,
          });

          res.json({
            mode: 'stripe',
            sessionId: session.id,
            checkoutUrl: session.url,
            amountUsd: tier.priceUsd,
            tierName: tier.name,
            notice: null,
          });
          return;
        } catch (stripeErr) {
          const errType =
            stripeErr && typeof stripeErr === 'object' && 'type' in stripeErr
              ? String((stripeErr as { type?: unknown }).type)
              : '';
          if (errType === 'StripeAuthenticationError') {
            stripeAuthRejected = true;
            fallbackNotice =
              'Preview test mode active: configured STRIPE_SECRET_KEY was rejected by Stripe. Update it in Secrets for live billing.';
            console.warn(
              'Stripe secret key rejected by Stripe API; falling back to signed preview test checkout.',
            );
          } else {
            throw stripeErr;
          }
        }
      }

      // Signed server-side test checkout session when live Stripe is not configured or key is invalid
      const sessionId = signTestSession({
        id: crypto.randomUUID(),
        tierId,
        amountUsd: tier.priceUsd,
        issuedAt: Date.now(),
      });

      res.json({
        mode: 'test_mode',
        sessionId,
        checkoutUrl: null,
        amountUsd: tier.priceUsd,
        tierName: tier.name,
        notice: fallbackNotice,
      });
    } catch (error) {
      console.error('Stripe checkout creation failed:', error);
      res.status(500).json({ error: 'Unable to initialize Stripe checkout session.' });
    }
  });

  app.post('/api/stripe/verify-session', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
      if (!sessionId) {
        res.status(400).json({ error: 'Missing checkout session ID.' });
        return;
      }

      if (stripeClient && !stripeAuthRejected && !sessionId.startsWith('test_sess_')) {
        try {
          const session = await stripeClient.checkout.sessions.retrieve(sessionId);
          const paid = session.payment_status === 'paid';
          res.json({
            verified: paid,
            paymentStatus: paid ? 'paid' : 'unpaid',
            tierId: session.metadata?.tierId || '',
            amountUsd: (session.amount_total || 0) / 100,
            sessionId: session.id,
          });
          return;
        } catch (stripeErr) {
          const errType =
            stripeErr && typeof stripeErr === 'object' && 'type' in stripeErr
              ? String((stripeErr as { type?: unknown }).type)
              : '';
          if (errType === 'StripeAuthenticationError') {
            stripeAuthRejected = true;
            res.status(400).json({
              error: 'Configured STRIPE_SECRET_KEY was rejected by Stripe during verification.',
            });
            return;
          }
          throw stripeErr;
        }
      }

      const verifiedTest = verifyTestSession(sessionId);
      if (!verifiedTest) {
        res.status(400).json({ error: 'Invalid or expired checkout session token.' });
        return;
      }

      res.json({
        verified: true,
        paymentStatus: 'test_mode',
        tierId: verifiedTest.tierId,
        amountUsd: verifiedTest.amountUsd,
        sessionId,
      });
    } catch (error) {
      console.error('Stripe verification failed:', error);
      res.status(500).json({ error: 'Unable to verify checkout session.' });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LightTheWorldTree server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
