import { useMemo } from 'react';
import { TIER_MAP } from '../data/tiers';
import type { TierId, TreeNode } from '../types/tree';

interface VipSkyZoneSectionProps {
  nodes: TreeNode[];
  onZoomToSkyZone: () => void;
  onLocateNode: (nodeId: string) => void;
  onClaimTier: (tierId: TierId) => void;
}

export function VipSkyZoneSection({
  nodes,
  onZoomToSkyZone,
  onLocateNode,
  onClaimTier,
}: VipSkyZoneSectionProps) {
  const skyNodes = useMemo(
    () =>
      nodes.filter(
        (n) => n.tierId === 'legacy_elite' || n.tierId === 'founders_circle',
      ),
    [nodes],
  );

  const eliteCount = skyNodes.filter((n) => n.tierId === 'legacy_elite').length;

  return (
    <section
      id="vip-sky-zone"
      className="border-t border-white/10 bg-[#051125] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#ffd56a]">
              Celestial Arch Above the Crown
            </p>
            <h2 className="font-display text-balance mt-2 text-4xl font-bold tracking-tight text-white sm:text-5xl">
              VIP Sky Zone
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Reserved exclusively for Legacy Elite ($300) and Founders Circle
              ($200) patrons. Stars placed in the Sky Zone orbit permanently
              above the summit crown star and appear in the Founder Hall of
              Fame.
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-6">
              <div>
                <dt className="text-xs text-slate-400">Sky Zone Stars</dt>
                <dd className="font-mono-tabular mt-1 text-2xl font-bold text-[#ffd56a]">
                  {skyNodes.length}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Legacy Elite Crown</dt>
                <dd className="font-mono-tabular mt-1 text-2xl font-bold text-white">
                  {eliteCount}
                </dd>
              </div>
            </dl>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onZoomToSkyZone}
                className="min-h-[44px] rounded-xl border border-[#ffd56a]/60 px-5 py-2.5 text-sm font-semibold text-[#ffd56a] transition-colors hover:bg-[#ffd56a] hover:text-[#051022] whitespace-nowrap cursor-pointer"
              >
                Zoom Into VIP Sky Zone
              </button>
              <button
                type="button"
                onClick={() => onClaimTier('legacy_elite')}
                className="min-h-[44px] rounded-xl bg-[#ff5b3d] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ff6e54] whitespace-nowrap cursor-pointer"
              >
                Claim Sky Zone Star ($300)
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {skyNodes.slice(0, 6).map((node) => {
                const tier = TIER_MAP[node.tierId];
                return (
                  <article
                    key={node.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#ffd56a]/30 bg-gradient-to-br from-[#231706] via-[#0c1a33] to-[#07152b] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span className="font-semibold text-[#ffd56a]">
                          {tier.name}
                        </span>
                        <span>{node.country}</span>
                      </div>
                      <h3 className="font-display mt-2 text-xl font-bold text-white">
                        {node.businessName || node.authorName}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        “{node.wishMessage}”
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onLocateNode(node.id)}
                      className="mt-4 self-start text-xs font-semibold text-[#ffd56a] hover:underline cursor-pointer"
                    >
                      Inspect in Sky Zone
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
