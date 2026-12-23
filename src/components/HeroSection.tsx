import type { GlobalStats, TreeFilterCategory, TreeNode } from '../types/tree';
import { formatExactNumber, formatUsdCompact } from '../utils/treeLogic';
import { WorldTreeCanvas, type TreeCameraTarget } from './WorldTreeCanvas';

interface HeroSectionProps {
  stats: GlobalStats;
  nodes: TreeNode[];
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  filterCategory: TreeFilterCategory;
  onFilterChange: (category: TreeFilterCategory) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenLightModal: () => void;
  snowEnabled: boolean;
  onToggleSnow: () => void;
  cameraTarget: TreeCameraTarget | null;
}

export function HeroSection({
  stats,
  nodes,
  selectedNodeId,
  onSelectNode,
  filterCategory,
  onFilterChange,
  searchQuery,
  onSearchChange,
  onOpenLightModal,
  snowEnabled,
  onToggleSnow,
  cameraTarget,
}: HeroSectionProps) {
  return (
    <section
      id="tree-showcase"
      className="mx-auto max-w-7xl px-4 pt-8 pb-14 sm:px-6 lg:px-10 lg:pt-10 lg:pb-20"
    >
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: Editorial Proposition, Primary CTA & Live Impact Metrics */}
        <div className="lg:col-span-6 lg:pt-8">
          <p className="text-sm font-medium text-slate-300">
            <span className="tabular-nums text-[#ffd56a]">
              {formatExactNumber(stats.countriesCount)} Countries
            </span>
            <span aria-hidden="true" className="mx-2 text-slate-500">
              ·
            </span>
            <span className="tabular-nums">
              {formatExactNumber(stats.lightsLit)} Lights Lit
            </span>
          </p>

          <h1 className="font-display text-balance mt-5 text-5xl font-bold leading-[1.03] tracking-tight text-white sm:text-6xl lg:text-[68px]">
            Millions visit.
            <br />
            <span className="text-[#ffd56a]">Few are remembered.</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
            Join the world&apos;s largest digital Christmas Tree and place your
            wish, business, star, or legacy forever.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={onOpenLightModal}
              className="min-h-[48px] rounded-xl bg-[#ff5b3d] px-7 py-3.5 text-base font-semibold text-white transition-colors duration-150 hover:bg-[#ff6e54] active:translate-y-px whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd56a]"
            >
              Light My Wish
            </button>
            <a
              href="#choose-legacy"
              className="min-h-[44px] inline-flex items-center text-sm font-medium text-slate-300 transition-colors hover:text-[#ffd56a] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Explore 7 Legacy Tiers
            </a>
          </div>

          {/* Clean 3-Stat Architectural Strip */}
          <dl className="mt-12 grid grid-cols-3 gap-2.5 border-t border-white/10 pt-8 sm:gap-4">
            <div className="min-w-0 rounded-xl border border-white/10 bg-[#071730] p-3 sm:p-5">
              <dt className="text-xs font-medium text-slate-400">Lights Lit</dt>
              <dd
                data-testid="stat-lights-lit"
                className="font-mono-tabular mt-1.5 text-[15px] font-semibold text-[#ffd56a] min-[420px]:text-lg sm:text-2xl"
              >
                {formatExactNumber(stats.lightsLit)}
              </dd>
            </div>

            <div className="min-w-0 rounded-xl border border-white/10 bg-[#071730] p-3 sm:p-5">
              <dt className="text-xs font-medium text-slate-400">Countries</dt>
              <dd
                data-testid="stat-countries"
                className="font-mono-tabular mt-1.5 text-[15px] font-semibold text-[#ffd56a] min-[420px]:text-lg sm:text-2xl"
              >
                {formatExactNumber(stats.countriesCount)}
              </dd>
            </div>

            <div className="min-w-0 rounded-xl border border-white/10 bg-[#071730] p-3 sm:p-5">
              <dt className="text-xs font-medium text-slate-400">Raised</dt>
              <dd
                data-testid="stat-raised"
                className="font-mono-tabular mt-1.5 text-[15px] font-semibold text-[#ffd56a] min-[420px]:text-lg sm:text-2xl"
              >
                {formatUsdCompact(stats.totalRaisedUsd)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Right Column: Interactive World Tree & Dedication Inspector */}
        <div className="lg:col-span-6">
          <WorldTreeCanvas
            nodes={nodes}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
            filterCategory={filterCategory}
            onFilterChange={onFilterChange}
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            onOpenLightModal={onOpenLightModal}
            snowEnabled={snowEnabled}
            onToggleSnow={onToggleSnow}
            cameraTarget={cameraTarget}
          />
        </div>
      </div>
    </section>
  );
}
