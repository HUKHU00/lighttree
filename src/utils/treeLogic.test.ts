import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_COUNTRY_LEADERBOARD, BASE_GLOBAL_STATS, SEED_TREE_NODES } from '../data/seedWishes';
import {
  assignTreeCoordinates,
  calculateGlobalStats,
  computeCountryLeaderboard,
  filterTreeNodes,
  validateWishForm,
} from './treeLogic';
import { generateDynamicLightField } from './lightField';
import {
  BASE_WISE_PAYMENT_LINK,
  hasCustomWiseLink,
  resolveWisePaymentLink,
} from '../config/wise';
import type { TreeNode } from '../types/tree';

test('generateDynamicLightField produces 10,000+ lights within tree bounds', () => {
  const lights = generateDynamicLightField(10400);
  assert.ok(lights.length >= 10000);
  assert.equal(lights.length, 10400);
  for (const pt of lights) {
    assert.ok(pt.x >= 70 && pt.x <= 490, `x out of bounds: ${pt.x}`);
    assert.ok(pt.y >= 30 && pt.y <= 575, `y out of bounds: ${pt.y}`);
    assert.ok(pt.radius > 0);
  }
});

test('calculateGlobalStats increments lightsLit, totalRaisedUsd, and new countries', () => {
  const placed: TreeNode[] = [
    {
      id: 'u1',
      authorName: 'Alice',
      country: 'United States',
      countryCode: 'US',
      tierId: 'golden_star',
      wishMessage: 'Peace and joy.',
      createdAt: '2026-12-16T01:00:00Z',
      x: 280,
      y: 380,
      isUserPlaced: true,
    },
    {
      id: 'u2',
      authorName: 'Soren',
      country: 'Finland',
      countryCode: 'FI',
      tierId: 'legacy_elite',
      wishMessage: 'Forever remembered.',
      createdAt: '2026-12-16T01:05:00Z',
      x: 240,
      y: 64,
      isUserPlaced: true,
    },
  ];

  const result = calculateGlobalStats(BASE_GLOBAL_STATS, BASE_COUNTRY_LEADERBOARD, placed);
  assert.equal(result.lightsLit, BASE_GLOBAL_STATS.lightsLit + 2);
  assert.equal(result.countriesCount, BASE_GLOBAL_STATS.countriesCount + 1);
  assert.equal(result.totalRaisedUsd, BASE_GLOBAL_STATS.totalRaisedUsd + 303.99);
});

test('computeCountryLeaderboard merges user wishes into existing and new countries', () => {
  const placed: TreeNode[] = [
    {
      id: 'u1',
      authorName: 'Test Sponsor',
      country: 'Norway',
      countryCode: 'NO',
      tierId: 'corporate_sponsor',
      wishMessage: 'Supporting the North.',
      createdAt: '2026-12-16T01:00:00Z',
      x: 260,
      y: 260,
    },
  ];

  const ranked = computeCountryLeaderboard(BASE_COUNTRY_LEADERBOARD, placed, 'lights');
  const norway = ranked.find((c) => c.country === 'Norway');
  assert.ok(norway);
  assert.equal(norway.lightsCount, 62401);
  assert.equal(norway.totalRaisedUsd, 214850);
  assert.equal(ranked[0].country, 'United States');
});

test('assignTreeCoordinates places sky tiers above spire and tree tiers inside conifer silhouette', () => {
  const skyPos = assignTreeCoordinates('legacy_elite', 3);
  assert.ok(skyPos.y < 130, `Expected sky node y < 130, got ${skyPos.y}`);

  const topPos = assignTreeCoordinates('top_star', 4);
  assert.ok(topPos.y >= 145 && topPos.y <= 220);

  const basePos = assignTreeCoordinates('christmas_light', 7);
  assert.ok(basePos.y >= 415 && basePos.y <= 550);
  assert.ok(basePos.x >= 100 && basePos.x <= 460);
});

test('filterTreeNodes filters by category and search query', () => {
  const vipOnly = filterTreeNodes(SEED_TREE_NODES, 'sky_vip');
  assert.ok(vipOnly.length > 0);
  assert.ok(
    vipOnly.every((n) => n.tierId === 'legacy_elite' || n.tierId === 'founders_circle'),
  );

  const searched = filterTreeNodes(SEED_TREE_NODES, 'all', 'Norway');
  assert.ok(searched.some((n) => n.country === 'Norway'));
});

test('validateWishForm enforces required fields and business website URLs', () => {
  const emptyErrors = validateWishForm({
    tierId: 'christmas_light',
    authorName: '',
    country: '',
    wishMessage: 'Hi',
    businessName: '',
    websiteUrl: '',
  });
  assert.ok(emptyErrors.authorName);
  assert.ok(emptyErrors.country);
  assert.ok(emptyErrors.wishMessage);

  const businessErrors = validateWishForm({
    tierId: 'business_light',
    authorName: 'Jane Doe',
    country: 'Canada',
    wishMessage: 'Warm wishes from Toronto!',
    businessName: 'Northern Bakery',
    websiteUrl: 'not-a-url',
  });
  assert.ok(businessErrors.websiteUrl);
  assert.equal(businessErrors.authorName, undefined);

  const valid = validateWishForm({
    tierId: 'business_light',
    authorName: 'Jane Doe',
    country: 'Canada',
    wishMessage: 'Warm wishes from Toronto!',
    businessName: 'Northern Bakery',
    websiteUrl: 'https://northernbakery.example.com',
  });
  assert.deepEqual(valid, {});
});

test('resolveWisePaymentLink uses base link by default and supports optional per-tier overrides', () => {
  assert.equal(resolveWisePaymentLink('christmas_light'), BASE_WISE_PAYMENT_LINK);
  assert.equal(resolveWisePaymentLink('legacy_elite'), BASE_WISE_PAYMENT_LINK);
  assert.equal(hasCustomWiseLink('golden_star'), false);

  const customUrl = 'https://wise.com/pay/r/custom-tier-100';
  const overrides = {
    corporate_sponsor: customUrl,
    golden_star: '   ',
    top_star: 'http://insecure.example.com/pay',
  };

  assert.equal(resolveWisePaymentLink('corporate_sponsor', overrides), customUrl);
  assert.equal(hasCustomWiseLink('corporate_sponsor', overrides), true);
  assert.equal(resolveWisePaymentLink('golden_star', overrides), BASE_WISE_PAYMENT_LINK);
  assert.equal(hasCustomWiseLink('golden_star', overrides), false);
  assert.equal(resolveWisePaymentLink('top_star', overrides), BASE_WISE_PAYMENT_LINK);
});

