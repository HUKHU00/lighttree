import { AVAILABLE_COUNTRIES } from '../data/seedWishes';
import { TIER_MAP } from '../data/tiers';
import type {
  CountryStat,
  GlobalStats,
  TierId,
  TreeFilterCategory,
  TreeNode,
  WishFormErrors,
  WishFormInput,
} from '../types/tree';

export function resolveCountryCode(countryName: string): string {
  const match = AVAILABLE_COUNTRIES.find(
    (c) => c.name.toLowerCase() === countryName.trim().toLowerCase(),
  );
  if (match) return match.code;
  const cleaned = countryName.trim().replace(/[^a-zA-Z]/g, '').toUpperCase();
  return cleaned.slice(0, 2) || 'GL';
}

export function calculateGlobalStats(
  baseStats: GlobalStats,
  baseCountries: CountryStat[],
  userWishes: TreeNode[],
): GlobalStats {
  const knownCountries = new Set(baseCountries.map((c) => c.country.toLowerCase()));
  let extraRaised = 0;

  for (const wish of userWishes) {
    const tier = TIER_MAP[wish.tierId];
    extraRaised += tier ? tier.price : 0;
    const normalized = wish.country.trim().toLowerCase();
    if (normalized) {
      knownCountries.add(normalized);
    }
  }

  const extraCountries = Math.max(0, knownCountries.size - baseCountries.length);

  return {
    lightsLit: baseStats.lightsLit + userWishes.length,
    countriesCount: baseStats.countriesCount + extraCountries,
    totalRaisedUsd: Math.round((baseStats.totalRaisedUsd + extraRaised) * 100) / 100,
  };
}

export function computeCountryLeaderboard(
  baseCountries: CountryStat[],
  userWishes: TreeNode[],
  sortBy: 'lights' | 'raised' = 'lights',
  searchQuery = '',
): CountryStat[] {
  const map = new Map<string, CountryStat>();

  for (const entry of baseCountries) {
    map.set(entry.country.toLowerCase(), { ...entry });
  }

  for (const wish of userWishes) {
    const key = wish.country.trim().toLowerCase();
    if (!key) continue;
    const tier = TIER_MAP[wish.tierId];
    const price = tier ? tier.price : 0;
    const existing = map.get(key);
    if (existing) {
      existing.lightsCount += 1;
      existing.totalRaisedUsd = Math.round((existing.totalRaisedUsd + price) * 100) / 100;
    } else {
      map.set(key, {
        country: wish.country.trim(),
        countryCode: wish.countryCode || resolveCountryCode(wish.country),
        lightsCount: 1,
        totalRaisedUsd: price,
      });
    }
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const list = Array.from(map.values()).filter((item) => {
    if (!normalizedQuery) return true;
    return (
      item.country.toLowerCase().includes(normalizedQuery) ||
      item.countryCode.toLowerCase().includes(normalizedQuery)
    );
  });

  list.sort((a, b) => {
    if (sortBy === 'raised') {
      return b.totalRaisedUsd - a.totalRaisedUsd || b.lightsCount - a.lightsCount;
    }
    return b.lightsCount - a.lightsCount || b.totalRaisedUsd - a.totalRaisedUsd;
  });

  return list;
}

/**
 * Deterministically assigns (x, y) coordinates in the 560x660 World Tree SVG canvas
 * so every newly placed wish illuminates strictly within its tier's visual zone.
 */
export function assignTreeCoordinates(
  tierId: TierId,
  sequenceIndex: number,
): { x: number; y: number } {
  const goldenRatio = 0.61803398875;
  const t = ((sequenceIndex * goldenRatio) % 1 + 1) % 1;
  const s = (((sequenceIndex * 0.381966 + 0.27) % 1) + 1) % 1;
  const centerX = 280;

  if (tierId === 'legacy_elite' || tierId === 'founders_circle') {
    // Arched celestial sky band above the spire (y: 48..106)
    const angle = Math.PI * (0.14 + 0.72 * t);
    const radius = tierId === 'legacy_elite' ? 108 + s * 18 : 138 + s * 22;
    return {
      x: Math.round(centerX - Math.cos(angle) * radius),
      y: Math.round(138 - Math.sin(angle) * (radius * 0.72)),
    };
  }

  let yMin = 415;
  let yMax = 550;

  if (tierId === 'top_star') {
    yMin = 148;
    yMax = 216;
  } else if (tierId === 'corporate_sponsor' || tierId === 'business_light') {
    yMin = 235;
    yMax = 365;
  } else if (tierId === 'golden_star') {
    yMin = 325;
    yMax = 475;
  }

  const y = Math.round(yMin + s * (yMax - yMin));
  // Tree triangle spans y: 125 (half-width 14) down to y: 565 (half-width 176)
  const progress = Math.max(0, Math.min(1, (y - 125) / (565 - 125)));
  const maxHalfWidth = 14 + progress * 162;
  const offset = (t * 2 - 1) * maxHalfWidth * 0.86;

  return {
    x: Math.round(centerX + offset),
    y,
  };
}

export function filterTreeNodes(
  nodes: TreeNode[],
  category: TreeFilterCategory,
  searchQuery = '',
): TreeNode[] {
  const query = searchQuery.trim().toLowerCase();

  return nodes.filter((node) => {
    if (category === 'sky_vip') {
      if (node.tierId !== 'legacy_elite' && node.tierId !== 'founders_circle') {
        return false;
      }
    } else if (category === 'sponsors') {
      if (
        node.tierId !== 'corporate_sponsor' &&
        node.tierId !== 'business_light'
      ) {
        return false;
      }
    } else if (category === 'stars_wishes') {
      if (
        node.tierId !== 'top_star' &&
        node.tierId !== 'golden_star' &&
        node.tierId !== 'christmas_light'
      ) {
        return false;
      }
    }

    if (!query) return true;

    return (
      node.authorName.toLowerCase().includes(query) ||
      node.country.toLowerCase().includes(query) ||
      node.wishMessage.toLowerCase().includes(query) ||
      (node.businessName?.toLowerCase().includes(query) ?? false)
    );
  });
}

export function validateWishForm(input: WishFormInput): WishFormErrors {
  const errors: WishFormErrors = {};
  const tier = TIER_MAP[input.tierId];

  const name = input.authorName.trim();
  if (name.length < 2) {
    errors.authorName = 'Please enter a name (at least 2 characters).';
  } else if (name.length > 60) {
    errors.authorName = 'Name must be 60 characters or fewer.';
  }

  const country = input.country.trim();
  if (country.length < 2) {
    errors.country = 'Please select or enter a country.';
  }

  const message = input.wishMessage.trim();
  if (message.length < 4) {
    errors.wishMessage = 'Please write a short wish or legacy message (at least 4 characters).';
  } else if (message.length > 240) {
    errors.wishMessage = 'Message must be 240 characters or fewer.';
  }

  const requiresBusiness =
    input.tierId === 'business_light' || input.tierId === 'corporate_sponsor';
  const businessName = input.businessName.trim();

  if (requiresBusiness && businessName.length < 2) {
    errors.businessName = 'Please enter your business or organization name.';
  } else if (businessName.length > 80) {
    errors.businessName = 'Business name must be 80 characters or fewer.';
  }

  const url = input.websiteUrl.trim();
  if (tier.supportsWebsite && url.length > 0) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.websiteUrl = 'Website URL must begin with https:// or http://.';
      }
    } catch {
      errors.websiteUrl = 'Please enter a valid website URL (e.g. https://example.com).';
    }
  } else if (requiresBusiness && url.length === 0) {
    errors.websiteUrl = 'Please include your business website URL (e.g. https://example.com).';
  }

  return errors;
}

export function formatExactNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

export function formatMillionsCompact(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`;
  }
  return formatExactNumber(value);
}

export function formatUsdCompact(value: number): string {
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(1)}K`;
  }
  return `$${value.toFixed(2)}`;
}
