import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CountryStat } from '../types/tree';
import { formatExactNumber, formatUsdCompact } from '../utils/treeLogic';

interface LeaderboardSectionProps {
  countries: CountryStat[];
}

export function LeaderboardSection({ countries }: LeaderboardSectionProps) {
  const [sortBy, setSortBy] = useState<'lights' | 'raised'>('lights');
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const filtered = normalized
      ? countries.filter(
          (c) =>
            c.country.toLowerCase().includes(normalized) ||
            c.countryCode.toLowerCase().includes(normalized),
        )
      : [...countries];

    filtered.sort((a, b) =>
      sortBy === 'raised'
        ? b.totalRaisedUsd - a.totalRaisedUsd || b.lightsCount - a.lightsCount
        : b.lightsCount - a.lightsCount || b.totalRaisedUsd - a.totalRaisedUsd,
    );

    return filtered;
  }, [countries, query, sortBy]);

  const maxMetric = useMemo(() => {
    if (rows.length === 0) return 1;
    return sortBy === 'raised'
      ? Math.max(...rows.map((r) => r.totalRaisedUsd), 1)
      : Math.max(...rows.map((r) => r.lightsCount), 1);
  }, [rows, sortBy]);

  return (
    <section
      id="leaderboard"
      className="border-t border-white/10 bg-[#051226] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-[#ffd56a]">
              Global Illumination Standings
            </p>
            <h2 className="font-display text-balance mt-2 text-4xl font-bold tracking-tight text-white sm:text-5xl">
              World Leaderboard
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Countries ranked by wishes placed and total contributions across
              the tree.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div
              role="group"
              aria-label="Sort leaderboard"
              className="inline-flex rounded-xl border border-white/12 bg-[#071832] p-1"
            >
              <button
                type="button"
                onClick={() => setSortBy('lights')}
                aria-pressed={sortBy === 'lights'}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sortBy === 'lights'
                    ? 'bg-[#ffd56a] text-[#051022]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                By Lights Lit
              </button>
              <button
                type="button"
                onClick={() => setSortBy('raised')}
                aria-pressed={sortBy === 'raised'}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sortBy === 'raised'
                    ? 'bg-[#ffd56a] text-[#051022]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                By Total Raised
              </button>
            </div>

            <div className="relative min-w-[210px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter country..."
                aria-label="Filter leaderboard by country"
                className="min-h-[42px] w-full rounded-xl border border-white/12 bg-[#071832] pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-400 focus:border-[#ffd56a] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-10 overflow-x-auto rounded-2xl border border-white/12 bg-[#071832]">
          <table className="w-full min-w-[600px] border-collapse text-left">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                <th className="py-4 pl-6 pr-4 w-20">Rank</th>
                <th className="py-4 px-4">Country</th>
                <th className="py-4 px-4">Share</th>
                <th className="py-4 px-4 text-right">Lights Lit</th>
                <th className="py-4 pl-4 pr-6 text-right">Total Raised</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-sm">
              {rows.map((row, idx) => {
                const metric =
                  sortBy === 'raised' ? row.totalRaisedUsd : row.lightsCount;
                const pct = Math.max(4, Math.round((metric / maxMetric) * 100));

                return (
                  <tr
                    key={row.country}
                    className="transition-colors hover:bg-white/[0.03]"
                  >
                    <td className="font-mono-tabular py-4 pl-6 pr-4 text-slate-400">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-4 px-4 font-medium text-white">
                      <span>{row.country}</span>
                      <span className="ml-2 text-xs text-slate-400">
                        {row.countryCode}
                      </span>
                    </td>
                    <td className="py-4 px-4 w-48">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[#ffd56a]"
                        />
                      </div>
                    </td>
                    <td className="font-mono-tabular py-4 px-4 text-right text-slate-200">
                      {formatExactNumber(row.lightsCount)}
                    </td>
                    <td className="font-mono-tabular py-4 pl-4 pr-6 text-right font-semibold text-[#ffd56a]">
                      {formatUsdCompact(row.totalRaisedUsd)}
                    </td>
                  </tr>
                );
              })}

              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-sm text-slate-400"
                  >
                    No countries match “{query}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
