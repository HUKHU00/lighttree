export type TierId =
  | 'christmas_light'
  | 'golden_star'
  | 'top_star'
  | 'business_light'
  | 'corporate_sponsor'
  | 'founders_circle'
  | 'legacy_elite';

export type TreeZone = 'base' | 'mid' | 'upper' | 'crown' | 'sky';

export type TreeFilterCategory = 'all' | 'sky_vip' | 'sponsors' | 'stars_wishes';

export interface LegacyTier {
  id: TierId;
  name: string;
  price: number;
  priceLabel: string;
  shortDescription: string;
  placementSummary: string;
  zone: TreeZone;
  isVip: boolean;
  supportsWebsite: boolean;
  accentHex: string;
  glowHex: string;
}

export interface TreeNode {
  id: string;
  authorUid?: string;
  authorName: string;
  country: string;
  countryCode: string;
  tierId: TierId;
  wishMessage: string;
  businessName?: string;
  websiteUrl?: string;
  paymentStatus?: 'paid' | 'test_mode' | 'pending_verification';
  stripeSessionId?: string;
  wiseReference?: string;
  createdAt: string;
  x: number;
  y: number;
  isUserPlaced?: boolean;
}

export interface DynamicLightPoint {
  x: number;
  y: number;
  radius: number;
  color: string;
  phase: number;
  speed: number;
  zone: 'sky' | 'crown' | 'upper' | 'mid' | 'base';
}

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  country: string;
  bio: string;
  totalLights: number;
  totalContributedUsd: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CountryStat {
  country: string;
  countryCode: string;
  lightsCount: number;
  totalRaisedUsd: number;
}

export interface GlobalStats {
  lightsLit: number;
  countriesCount: number;
  totalRaisedUsd: number;
}

export interface WishFormInput {
  tierId: TierId;
  authorName: string;
  country: string;
  wishMessage: string;
  businessName: string;
  websiteUrl: string;
}

export interface WishFormErrors {
  authorName?: string;
  country?: string;
  wishMessage?: string;
  businessName?: string;
  websiteUrl?: string;
}
