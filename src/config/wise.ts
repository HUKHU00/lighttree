import type { TierId } from '../types/tree';

/**
 * Default Wise payment link used for all legacy placement tiers.
 */
export const BASE_WISE_PAYMENT_LINK = 'https://wise.com/pay/r/TILOriT420abKf4';

/**
 * Optional per-tier Wise link overrides.
 * Leave a tier omitted (or empty) to fall back to BASE_WISE_PAYMENT_LINK automatically.
 *
 * Example:
 * golden_star: 'https://wise.com/pay/r/your-custom-override',
 */
export const TIER_WISE_LINK_OVERRIDES: Partial<Record<TierId, string>> = {};

function isValidHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Resolves the Wise payment URL for a tier, preferring a valid override if configured
 * and falling back to BASE_WISE_PAYMENT_LINK.
 */
export function resolveWisePaymentLink(
  tierId: TierId,
  overrides: Partial<Record<TierId, string>> = TIER_WISE_LINK_OVERRIDES,
): string {
  const custom = overrides[tierId]?.trim();
  if (custom && isValidHttpsUrl(custom)) {
    return custom;
  }
  return BASE_WISE_PAYMENT_LINK;
}

/**
 * Returns true when a tier uses a custom override URL instead of the base Wise link.
 */
export function hasCustomWiseLink(
  tierId: TierId,
  overrides: Partial<Record<TierId, string>> = TIER_WISE_LINK_OVERRIDES,
): boolean {
  const custom = overrides[tierId]?.trim();
  return Boolean(custom && isValidHttpsUrl(custom));
}
