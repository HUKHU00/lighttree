export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#040c1a] py-12 text-sm text-slate-400">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 sm:flex-row lg:px-10">
        <p>© 2026 LightTheWorldTree.com</p>
        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6">
          <a href="#tree-showcase" className="hover:text-[#ffd56a] transition-colors">
            Tree
          </a>
          <a href="#vip-sky-zone" className="hover:text-[#ffd56a] transition-colors">
            VIP Sky Zone
          </a>
          <a href="#choose-legacy" className="hover:text-[#ffd56a] transition-colors">
            Legacy Tiers
          </a>
          <a href="#leaderboard" className="hover:text-[#ffd56a] transition-colors">
            Leaderboard
          </a>
          <a href="#hall-of-fame" className="hover:text-[#ffd56a] transition-colors">
            Founder Hall Of Fame
          </a>
          <a href="#sponsors" className="hover:text-[#ffd56a] transition-colors">
            Sponsors
          </a>
          <a href="#user-profile" className="hover:text-[#ffd56a] transition-colors">
            Profile
          </a>
        </nav>
      </div>
    </footer>
  );
}
