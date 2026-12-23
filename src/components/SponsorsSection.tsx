import { ExternalLink } from 'lucide-react';
import { useMemo } from 'react';
import { TIER_MAP } from '../data/tiers';
import type { TierId, TreeNode } from '../types/tree';

interface SponsorsSectionProps {
  nodes: TreeNode[];
  onLocateOnTree: (nodeId: string) => void;
  onOpenSponsorModal: (tierId: TierId) => void;
}

export function SponsorsSection({
  nodes,
  onLocateOnTree,
  onOpenSponsorModal,
}: SponsorsSectionProps) {
  const sponsors = useMemo(() => {
    return nodes.filter(
      (n) =>
        n.tierId === 'corporate_sponsor' ||
        n.tierId === 'business_light' ||
        Boolean(n.businessName && n.websiteUrl),
    );
  }, [nodes]);

  return (
    <section
      id="sponsors"
      className="border-t border-white/10 bg-[#051226] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#ffd56a]">
              Corporate Branches &amp; Business Profiles
            </p>
            <h2 className="font-display text-balance mt-2 text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Tree Sponsors
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Organizations lighting dedicated branches and connecting their
              community missions directly from the tree.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenSponsorModal('corporate_sponsor')}
            className="min-h-[44px] self-start rounded-xl border border-[#ffd56a]/60 px-5 py-2.5 text-sm font-semibold text-[#ffd56a] transition-colors hover:bg-[#ffd56a] hover:text-[#051022] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sponsor a Branch
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {sponsors.map((sponsor) => {
            const tier = TIER_MAP[sponsor.tierId];
            return (
              <article
                key={sponsor.id}
                className="flex flex-col justify-between rounded-2xl border border-white/12 bg-[#071832] p-6"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-semibold text-[#ffd56a]">
                      {tier.name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{sponsor.country}</span>
                  </div>

                  <h3 className="mt-3 text-xl font-semibold text-white">
                    {sponsor.businessName || sponsor.authorName}
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                    {sponsor.wishMessage}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <button
                    type="button"
                    onClick={() => onLocateOnTree(sponsor.id)}
                    className="min-h-[36px] text-xs font-semibold text-slate-300 hover:text-[#ffd56a] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    View on Tree
                  </button>

                  {sponsor.websiteUrl && (
                    <a
                      href={sponsor.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#ffd56a] hover:underline whitespace-nowrap shrink-0"
                    >
                      Visit Site
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
