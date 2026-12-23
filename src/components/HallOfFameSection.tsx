import { useMemo, useState } from 'react';
import { TIER_MAP } from '../data/tiers';
import type { TierId, TreeNode } from '../types/tree';

interface HallOfFameSectionProps {
  nodes: TreeNode[];
  onLocateOnTree: (nodeId: string) => void;
  onClaimLegacy: (tierId: TierId) => void;
}

type HallFilter = 'all' | 'legacy_elite' | 'founders_circle';

export function HallOfFameSection({
  nodes,
  onLocateOnTree,
  onClaimLegacy,
}: HallOfFameSectionProps) {
  const [filter, setFilter] = useState<HallFilter>('all');

  const inductees = useMemo(() => {
    return nodes.filter((node) => {
      if (filter === 'legacy_elite') return node.tierId === 'legacy_elite';
      if (filter === 'founders_circle') return node.tierId === 'founders_circle';
      return (
        node.tierId === 'legacy_elite' || node.tierId === 'founders_circle'
      );
    });
  }, [nodes, filter]);

  return (
    <section
      id="hall-of-fame"
      className="border-t border-white/10 bg-[#041022] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#ffd56a]">
              Permanent Archive · VIP Sky Zone
            </p>
            <h2 className="font-display text-balance mt-2 text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Founder Hall Of Fame
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Founders Circle and Legacy Elite patrons whose names and wishes
              anchor the crown of the World Tree.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter Hall of Fame inductees"
            className="inline-flex flex-wrap items-center gap-1 self-start rounded-xl border border-white/12 bg-[#071832] p-1"
          >
            {[
              { id: 'all' as const, label: 'All Inductees' },
              { id: 'legacy_elite' as const, label: 'Legacy Elite ($300)' },
              { id: 'founders_circle' as const, label: 'Founders Circle ($200)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                aria-pressed={filter === tab.id}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#ffd56a] text-[#051022]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {inductees.map((inductee) => {
            const tier = TIER_MAP[inductee.tierId];
            const isElite = inductee.tierId === 'legacy_elite';

            return (
              <article
                key={inductee.id}
                className={`flex flex-col justify-between rounded-2xl border p-6 ${
                  isElite
                    ? 'border-[#ffd56a]/45 bg-gradient-to-b from-[#251805] to-[#0b1629]'
                    : 'border-white/12 bg-[#071832]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="font-semibold text-[#ffd56a]">
                      {tier.name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{inductee.country}</span>
                  </div>

                  <h3 className="font-display mt-3 text-2xl font-bold text-white">
                    {inductee.businessName || inductee.authorName}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    “{inductee.wishMessage}”
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                  <span className="font-mono-tabular text-xs text-slate-400">
                    {tier.priceLabel} Plaque
                  </span>
                  <button
                    type="button"
                    onClick={() => onLocateOnTree(inductee.id)}
                    className="min-h-[36px] text-xs font-semibold text-[#ffd56a] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Inspect on Tree
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#ffd56a]/30 bg-[#081a35] px-6 py-5">
          <p className="text-sm text-slate-200">
            Reserve a permanent plaque in the Legacy Elite Sky Zone before the
            season closes.
          </p>
          <button
            type="button"
            onClick={() => onClaimLegacy('legacy_elite')}
            className="min-h-[42px] rounded-xl bg-[#ffd56a] px-5 py-2 text-sm font-bold text-[#051022] transition-colors hover:bg-[#ffe394] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Join Hall Of Fame
          </button>
        </div>
      </div>
    </section>
  );
}
