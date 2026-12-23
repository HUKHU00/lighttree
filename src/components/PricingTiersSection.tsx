import { LEGACY_TIERS } from '../data/tiers';
import type { TierId } from '../types/tree';

interface PricingTiersSectionProps {
  onSelectTier: (tierId: TierId) => void;
}

export function PricingTiersSection({ onSelectTier }: PricingTiersSectionProps) {
  const personalTiers = LEGACY_TIERS.filter(
    (t) => t.id === 'christmas_light' || t.id === 'golden_star' || t.id === 'top_star',
  );
  const businessTiers = LEGACY_TIERS.filter(
    (t) => t.id === 'business_light' || t.id === 'corporate_sponsor',
  );
  const vipTiers = LEGACY_TIERS.filter((t) => t.isVip);

  return (
    <section
      id="choose-legacy"
      className="border-t border-white/10 bg-[#041022] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-[#ffd56a]">
            7 Permanent Placement Tiers
          </p>
          <h2 className="font-display text-balance mt-2 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Choose Your Legacy
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            From a single warm wish on the lower boughs to an engraved plaque in
            the Legacy Elite Sky Zone, every contribution illuminates the tree.
          </p>
        </div>

        {/* Row 1: Personal Lights & Stars (3 balanced columns) */}
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {personalTiers.map((tier) => (
            <article
              key={tier.id}
              className="flex flex-col justify-between rounded-2xl border border-white/12 bg-[#071832] p-6 transition-colors duration-150 hover:border-[#ffd56a]/45"
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-lg font-semibold text-white">
                    {tier.name}
                  </h3>
                  <span
                    aria-hidden="true"
                    style={{
                      backgroundColor: tier.accentHex,
                      boxShadow: `0 0 12px ${tier.glowHex}`,
                    }}
                    className="h-3.5 w-3.5 shrink-0 rounded-full"
                  />
                </div>

                <div className="font-mono-tabular mt-4 text-4xl font-bold text-[#ffd56a]">
                  {tier.priceLabel}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {tier.shortDescription}
                </p>

                <p className="mt-4 border-t border-white/10 pt-3 text-xs text-slate-400">
                  {tier.placementSummary}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectTier(tier.id)}
                className="mt-6 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#ff5b3d] hover:border-[#ff5b3d] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd56a]"
              >
                Place {tier.name}
              </button>
            </article>
          ))}
        </div>

        {/* Row 2: Business & Corporate Branches (2 balanced columns) */}
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {businessTiers.map((tier) => (
            <article
              key={tier.id}
              className="flex flex-col justify-between rounded-2xl border border-white/12 bg-[#071832] p-6 transition-colors duration-150 hover:border-[#ffd56a]/45"
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-lg font-semibold text-white">
                    {tier.name}
                  </h3>
                  <span
                    aria-hidden="true"
                    style={{
                      backgroundColor: tier.accentHex,
                      boxShadow: `0 0 12px ${tier.glowHex}`,
                    }}
                    className="h-3.5 w-3.5 shrink-0 rounded-full"
                  />
                </div>

                <div className="font-mono-tabular mt-4 text-4xl font-bold text-[#ffd56a]">
                  {tier.priceLabel}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {tier.shortDescription}
                </p>

                <p className="mt-4 border-t border-white/10 pt-3 text-xs text-slate-400">
                  {tier.placementSummary}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectTier(tier.id)}
                className="mt-6 min-h-[44px] w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#ff5b3d] hover:border-[#ff5b3d] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd56a]"
              >
                Place {tier.name}
              </button>
            </article>
          ))}
        </div>

        {/* VIP Sky Zone & Founders Tiers */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {vipTiers.map((tier) => (
            <article
              key={tier.id}
              className="flex flex-col justify-between rounded-2xl border border-[#ffd56a]/55 bg-gradient-to-br from-[#2a1a04] via-[#1c1408] to-[#0b1629] p-7 transition-colors duration-150 hover:border-[#ffd56a]"
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#ffd56a]">
                      Sky Zone Inductee
                    </p>
                    <h3 className="font-display mt-1 text-2xl font-bold text-white">
                      {tier.name}
                    </h3>
                  </div>

                  <div className="font-mono-tabular text-4xl font-bold text-[#ffd56a]">
                    {tier.priceLabel}
                  </div>
                </div>

                <p className="mt-4 text-base leading-relaxed text-slate-200">
                  {tier.shortDescription}
                </p>

                <p className="mt-4 border-t border-[#ffd56a]/20 pt-3 text-xs text-[#ffe8a3]/80">
                  {tier.placementSummary}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectTier(tier.id)}
                className="mt-6 min-h-[46px] w-full rounded-xl bg-[#ffd56a] px-5 py-3 text-sm font-bold text-[#051022] transition-colors duration-150 hover:bg-[#ffe394] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Claim {tier.name}
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
