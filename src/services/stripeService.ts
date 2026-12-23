import type { TierId } from '../types/tree';

export interface StripeStatusResponse {
  stripeConfigured: boolean;
  mode: 'live_checkout' | 'test_mode';
  notice?: string | null;
}

export interface CreateCheckoutResponse {
  mode: 'stripe' | 'test_mode';
  sessionId: string;
  checkoutUrl: string | null;
  amountUsd: number;
  tierName: string;
  notice?: string | null;
}

export interface VerifyCheckoutResponse {
  verified: boolean;
  paymentStatus: 'paid' | 'test_mode' | 'unpaid';
  tierId: string;
  amountUsd: number;
  sessionId: string;
}

export async function getStripeStatus(): Promise<StripeStatusResponse> {
  const res = await fetch('/api/stripe/status');
  if (!res.ok) {
    return { stripeConfigured: false, mode: 'test_mode' };
  }
  return res.json();
}

export async function createCheckoutSession(payload: {
  tierId: TierId;
  authorName: string;
  country: string;
  wishMessage: string;
  businessName?: string;
  websiteUrl?: string;
}): Promise<CreateCheckoutResponse> {
  const res = await fetch('/api/stripe/create-checkout-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Could not start Stripe checkout.');
  }
  return data;
}

export async function verifyCheckoutSession(
  sessionId: string,
): Promise<VerifyCheckoutResponse> {
  const res = await fetch('/api/stripe/verify-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Could not verify Stripe session.');
  }
  return data;
}
