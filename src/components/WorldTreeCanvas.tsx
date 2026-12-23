import {
  CloudSnow,
  ExternalLink,
  RotateCcw,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { TIER_MAP } from '../data/tiers';
import type { TreeFilterCategory, TreeNode } from '../types/tree';
import { generateDynamicLightField } from '../utils/lightField';
import { formatExactNumber } from '../utils/treeLogic';

export interface TreeCameraTarget {
  zoom: number;
  panX: number;
  panY: number;
  nonce: number;
}

interface WorldTreeCanvasProps {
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

const FILTER_TABS: Array<{ id: TreeFilterCategory; label: string }> = [
  { id: 'all', label: 'All Lights' },
  { id: 'sky_vip', label: 'VIP Sky Zone' },
  { id: 'sponsors', label: 'Sponsors' },
  { id: 'stars_wishes', label: 'Stars & Wishes' },
];

export function WorldTreeCanvas({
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
}: WorldTreeCanvasProps) {
  const starCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    basePanX: number;
    basePanY: number;
  }>({ active: false, startX: 0, startY: 0, basePanX: 0, basePanY: 0 });

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const dynamicLights = useMemo(() => generateDynamicLightField(10400), []);

  const selectedNode =
    nodes.find((n) => n.id === selectedNodeId) ?? nodes[0] ?? null;

  useEffect(() => {
    if (!cameraTarget) return;
    setZoom(cameraTarget.zoom);
    setPan({ x: cameraTarget.panX, y: cameraTarget.panY });
  }, [cameraTarget]);

  // Background celestial stars
  useEffect(() => {
    const canvas = starCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 560;
    const height = 660;
    canvas.width = width;
    canvas.height = height;

    const fract = (n: number) => n - Math.floor(n);
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < 85; i++) {
      const seedA = fract(Math.sin((i + 1) * 12.9898) * 43758.5453);
      const seedB = fract(Math.sin((i + 1) * 78.233) * 24634.6345);
      const seedC = fract(Math.sin((i + 1) * 39.425) * 18421.1234);
      ctx.beginPath();
      ctx.arc(
        Math.round(seedA * width),
        Math.round(seedB * (height * 0.78)),
        0.55 + seedC * 1.15,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = `rgba(255, 240, 195, ${(0.18 + seedC * 0.44).toFixed(2)})`;
      ctx.fill();
    }
  }, []);

  // 10,400 dynamic twinkling lights pre-rendered into 4 offscreen layers for crisp, zero-lag compositing
  useEffect(() => {
    const canvas = lightsCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 560;
    const height = 660;
    canvas.width = width;
    canvas.height = height;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const layerCount = 4;
    const layers: HTMLCanvasElement[] = Array.from({ length: layerCount }, () => {
      const offscreen = document.createElement('canvas');
      offscreen.width = width;
      offscreen.height = height;
      return offscreen;
    });
    const layerCtxs = layers.map((l) => l.getContext('2d'));

    for (let i = 0; i < dynamicLights.length; i++) {
      const pt = dynamicLights[i];
      if (filterCategory === 'sky_vip' && pt.zone !== 'sky') continue;
      if (filterCategory === 'sponsors' && pt.zone !== 'upper') continue;
      if (filterCategory === 'stars_wishes' && pt.zone === 'sky') continue;

      const lCtx = layerCtxs[i % layerCount];
      if (!lCtx) continue;
      lCtx.fillStyle = pt.color;
      lCtx.beginPath();
      lCtx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      lCtx.fill();
    }

    const compositeLayers = (timeSec: number) => {
      ctx.clearRect(0, 0, width, height);
      for (let idx = 0; idx < layerCount; idx++) {
        const twinkle = prefersReduced
          ? 0.78
          : 0.48 + 0.52 * (0.5 + 0.5 * Math.sin(timeSec * (1.25 + idx * 0.42) + idx * 1.65));
        ctx.globalAlpha = twinkle;
        ctx.drawImage(layers[idx], 0, 0);
      }
      ctx.globalAlpha = 1;
    };

    if (prefersReduced) {
      compositeLayers(0);
      return;
    }

    let animId = 0;
    let lastDraw = 0;
    const tick = (now: number) => {
      // Composite pre-rendered layers at ~13fps for gentle shimmer with minimal CPU usage
      if (now - lastDraw >= 75) {
        lastDraw = now;
        compositeLayers(now / 1000);
      }
      animId = window.requestAnimationFrame(tick);
    };

    compositeLayers(0);
    animId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(animId);
  }, [dynamicLights, filterCategory]);

  const clampZoom = (next: number) =>
    Math.min(3.5, Math.max(1, Math.round(next * 100) / 100));

  const handleZoomIn = () => setZoom((z) => clampZoom(z + 0.45));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = clampZoom(z - 0.45);
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };
  const focusZone = (targetZoom: number, targetPanY: number) => {
    setZoom(targetZoom);
    setPan({ x: 0, y: targetPanY });
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      basePanX: pan.x,
      basePanY: pan.y,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const limit = (zoom - 1) * 180;
    setPan({
      x: Math.max(-limit, Math.min(limit, dragRef.current.basePanX + dx)),
      y: Math.max(-limit, Math.min(limit, dragRef.current.basePanY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="flex flex-col gap-3" data-testid="world-tree-panel">
      {/* Tree Controls Toolbar */}
      <div className="flex flex-col gap-2.5">
        <div
          role="group"
          aria-label="Filter lights on the tree"
          className="inline-flex w-full flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#071730] p-1"
        >
          {FILTER_TABS.map((tab) => {
            const active = filterCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterChange(tab.id)}
                aria-pressed={active}
                className={`min-h-[36px] flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd56a] ${
                  active
                    ? 'bg-[#ffd56a] text-[#051022] font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Find wish or country..."
              aria-label="Find wish or country on the tree"
              className="min-h-[38px] w-full rounded-xl border border-white/12 bg-[#071730] pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-400 focus:border-[#ffd56a] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={onToggleSnow}
            aria-pressed={snowEnabled}
            aria-label={snowEnabled ? 'Disable snowfall' : 'Enable snowfall'}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              snowEnabled
                ? 'border-[#ffd56a]/45 bg-[#0a2142] text-[#ffd56a]'
                : 'border-white/12 bg-[#071730] text-slate-400 hover:text-white'
            }`}
          >
            <CloudSnow className="h-3.5 w-3.5" />
            Snow
          </button>
        </div>
      </div>

      {/* Interactive World Tree Viewport */}
      <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-gradient-to-b from-[#041022] via-[#071b37] to-[#04101f] p-4 sm:p-5">
        {/* Top Stage Header + Zoom Controls */}
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-display text-base font-semibold tracking-wide text-[#ffd56a]">
              VIP Sky Zone &amp; Conifer Canopy
            </span>
            <p className="tabular-nums text-xs text-slate-400">
              {formatExactNumber(dynamicLights.length)} dynamic lights ·{' '}
              {nodes.length} featured wishes
            </p>
          </div>

          <div
            role="group"
            aria-label="Tree zoom controls"
            className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-[#051226] p-1"
          >
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 1}
              aria-label="Zoom out tree"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span
              data-testid="tree-zoom-level"
              className="font-mono-tabular min-w-[44px] text-center text-xs font-medium text-[#ffd56a]"
            >
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 3.5}
              aria-label="Zoom in tree"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Reset tree zoom"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Zone Quick-Focus Strip */}
        <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={handleResetView}
            className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-300 hover:border-[#ffd56a]/40 hover:text-[#ffd56a] cursor-pointer whitespace-nowrap"
          >
            Full Tree
          </button>
          <button
            type="button"
            onClick={() => focusZone(2.1, 185)}
            className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-300 hover:border-[#ffd56a]/40 hover:text-[#ffd56a] cursor-pointer whitespace-nowrap"
          >
            Zoom Sky Zone
          </button>
          <button
            type="button"
            onClick={() => focusZone(1.9, 60)}
            className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-300 hover:border-[#ffd56a]/40 hover:text-[#ffd56a] cursor-pointer whitespace-nowrap"
          >
            Zoom Crown
          </button>
          <button
            type="button"
            onClick={() => focusZone(1.85, -110)}
            className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-slate-300 hover:border-[#ffd56a]/40 hover:text-[#ffd56a] cursor-pointer whitespace-nowrap"
          >
            Zoom Canopy
          </button>
        </div>

        {/* Zoomable & Pannable Tree Stage */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className={`relative mx-auto w-full max-w-[395px] aspect-[560/660] overflow-hidden rounded-xl ${
            zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''
          }`}
          data-testid="world-tree-canvas"
        >
          <canvas
            ref={starCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          <div
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
            className="relative h-full w-full transition-transform duration-200 ease-out"
          >
            {/* Detailed Botanical Multi-Layer SVG Christmas Tree */}
            <svg
              viewBox="0 0 560 660"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="crownHalo" cx="50%" cy="17%" r="48%">
                  <stop offset="0%" stopColor="rgba(255, 213, 106, 0.28)" />
                  <stop offset="55%" stopColor="rgba(255, 213, 106, 0.06)" />
                  <stop offset="100%" stopColor="rgba(5, 16, 34, 0)" />
                </radialGradient>
                <linearGradient id="boughTop" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#1e5e4e" />
                  <stop offset="65%" stopColor="#113d32" />
                  <stop offset="100%" stopColor="#09241d" />
                </linearGradient>
                <linearGradient id="boughMid" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#195244" />
                  <stop offset="65%" stopColor="#0e332a" />
                  <stop offset="100%" stopColor="#071e18" />
                </linearGradient>
                <linearGradient id="boughBase" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#15473b" />
                  <stop offset="70%" stopColor="#0b2b23" />
                  <stop offset="100%" stopColor="#061914" />
                </linearGradient>
                <linearGradient id="trunkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#2e1a0f" />
                  <stop offset="45%" stopColor="#5a361f" />
                  <stop offset="100%" stopColor="#24130a" />
                </linearGradient>
                <linearGradient id="snowBase" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="rgba(224, 240, 255, 0.22)" />
                  <stop offset="100%" stopColor="rgba(148, 185, 224, 0.05)" />
                </linearGradient>
              </defs>

              <rect x="0" y="0" width="560" height="660" fill="url(#crownHalo)" />

              {/* VIP Sky Zone Celestial Arc */}
              <path
                d="M 106 124 A 185 116 0 0 1 454 124"
                fill="none"
                stroke="rgba(255, 213, 106, 0.28)"
                strokeWidth="1.2"
                strokeDasharray="4 6"
              />
              <path
                d="M 142 130 A 145 90 0 0 1 418 130"
                fill="none"
                stroke="rgba(255, 232, 163, 0.14)"
                strokeWidth="1"
              />

              {/* Snowy Ground Mound */}
              <ellipse cx="280" cy="608" rx="205" ry="22" fill="url(#snowBase)" />

              {/* Sculpted Cedar Trunk */}
              <path
                d="M 260 554 L 300 554 L 308 606 Q 280 612 252 606 Z"
                fill="url(#trunkGrad)"
                stroke="rgba(255,213,106,0.22)"
                strokeWidth="1"
              />

              {/* Tier 5: Base Evergreen Boughs with Scalloped Needles */}
              <path
                d="M 280 390 L 484 568 Q 446 584 410 572 Q 374 590 338 576 Q 308 592 280 580 Q 252 592 222 576 Q 186 590 150 572 Q 114 584 76 568 Z"
                fill="url(#boughBase)"
                stroke="rgba(255, 213, 106, 0.20)"
                strokeWidth="1.1"
              />
              {/* Tier 4: Lower-Mid Boughs */}
              <path
                d="M 280 302 L 448 474 Q 414 490 380 478 Q 346 494 312 482 Q 280 494 248 482 Q 214 494 180 478 Q 146 490 112 474 Z"
                fill="url(#boughMid)"
                stroke="rgba(255, 213, 106, 0.22)"
                strokeWidth="1.1"
              />
              {/* Tier 3: Central Canopy Boughs */}
              <path
                d="M 280 222 L 412 386 Q 382 400 350 388 Q 315 404 280 392 Q 245 404 210 388 Q 178 400 148 386 Z"
                fill="url(#boughMid)"
                stroke="rgba(255, 213, 106, 0.25)"
                strokeWidth="1.1"
              />
              {/* Tier 2: Upper Canopy Boughs */}
              <path
                d="M 280 158 L 374 298 Q 346 312 316 300 Q 280 314 244 300 Q 214 312 186 298 Z"
                fill="url(#boughTop)"
                stroke="rgba(255, 213, 106, 0.30)"
                strokeWidth="1.1"
              />
              {/* Tier 1: Crown Spire */}
              <path
                d="M 280 114 L 336 218 Q 308 230 280 224 Q 252 230 224 218 Z"
                fill="url(#boughTop)"
                stroke="rgba(255, 213, 106, 0.42)"
                strokeWidth="1.2"
              />

              {/* Botanical Bough Ribbing & Frost Edges */}
              <path
                d="M 280 124 L 280 572"
                stroke="rgba(255, 213, 106, 0.10)"
                strokeWidth="1.5"
              />
              <path
                d="M 232 206 Q 280 232 328 206"
                fill="none"
                stroke="rgba(255, 213, 106, 0.32)"
                strokeWidth="1.4"
              />
              <path
                d="M 194 288 Q 280 326 366 286"
                fill="none"
                stroke="rgba(255, 213, 106, 0.28)"
                strokeWidth="1.4"
              />
              <path
                d="M 156 376 Q 280 422 404 374"
                fill="none"
                stroke="rgba(255, 213, 106, 0.25)"
                strokeWidth="1.4"
              />
              <path
                d="M 122 464 Q 280 518 438 462"
                fill="none"
                stroke="rgba(255, 213, 106, 0.22)"
                strokeWidth="1.4"
              />
              <path
                d="M 88 552 Q 280 606 472 550"
                fill="none"
                stroke="rgba(255, 213, 106, 0.20)"
                strokeWidth="1.4"
              />

              {/* Ornate 8-Point Summit Crown Star */}
              <g transform="translate(280, 108)">
                <circle r="22" fill="rgba(255, 213, 106, 0.24)" />
                <path
                  d="M 0 -18 L 2.5 -5 L 12 -10 L 5 -2.5 L 18 0 L 5 2.5 L 12 10 L 2.5 5 L 0 18 L -2.5 5 L -12 10 L -5 2.5 L -18 0 L -5 -2.5 L -12 -10 L -2.5 -5 Z"
                  fill="#ffd56a"
                />
                <circle r="4" fill="#fff7d6" />
              </g>
            </svg>

            {/* 10,400 Dynamic Twinkling Lights Layer */}
            <canvas
              ref={lightsCanvasRef}
              data-testid="dynamic-lights-canvas"
              data-light-count={dynamicLights.length}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            />

            {/* Interactive Featured & User-Placed Wish Nodes */}
            {nodes.map((node) => {
              const tier = TIER_MAP[node.tierId];
              const isSelected = selectedNode?.id === node.id;
              const isSkyTier =
                node.tierId === 'legacy_elite' ||
                node.tierId === 'founders_circle' ||
                node.tierId === 'top_star';
              const leftPct = (node.x / 560) * 100;
              const topPct = (node.y / 660) * 100;

              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => onSelectNode(node.id)}
                  aria-label={`${node.businessName || node.authorName} — ${tier.name} (${node.country})`}
                  aria-pressed={isSelected}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                  }}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span
                    aria-hidden="true"
                    style={{
                      backgroundColor: tier.accentHex,
                      boxShadow: isSelected
                        ? `0 0 0 4px rgba(255,255,255,0.34), 0 0 18px ${tier.accentHex}`
                        : `0 0 12px ${tier.glowHex}`,
                    }}
                    className={`block transition-transform duration-150 group-hover:scale-125 ${
                      isSkyTier
                        ? 'h-3.5 w-3.5 rotate-45 rounded-[2px]'
                        : 'h-3 w-3 rounded-full'
                    } ${isSelected ? 'scale-125 ring-2 ring-white' : ''}`}
                  />
                </button>
              );
            })}
          </div>

          {nodes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
              <div className="rounded-xl border border-white/15 bg-[#051022]/90 px-5 py-4 text-sm text-slate-200">
                No matching lights on this filter. Try another filter or clear search.
              </div>
            </div>
          )}
        </div>

        {/* Selected Node Dedication Inspector */}
        {selectedNode ? (
          <div
            data-testid="selected-wish-inspector"
            className="mt-3 rounded-xl border border-white/12 bg-[#06152c] p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-medium text-[#ffd56a]">
                    {TIER_MAP[selectedNode.tierId].name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedNode.country}</span>
                  {selectedNode.isUserPlaced && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          selectedNode.paymentStatus === 'pending_verification'
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                        }
                      >
                        {selectedNode.paymentStatus === 'paid'
                          ? 'Stripe Verified'
                          : selectedNode.paymentStatus === 'pending_verification'
                            ? 'Pending Verification'
                            : 'Placed'}
                      </span>
                    </>
                  )}
                </div>
                <h3 className="mt-1 text-base font-semibold text-white">
                  {selectedNode.businessName || selectedNode.authorName}
                </h3>
              </div>

              {selectedNode.websiteUrl && (
                <a
                  href={selectedNode.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#ffd56a] transition-colors hover:bg-white/5"
                >
                  Visit Website
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              “{selectedNode.wishMessage}”
            </p>
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-[#06152c] p-4 text-sm text-slate-300">
            <span>Select any glowing star on the tree to read its dedication.</span>
            <button
              type="button"
              onClick={onOpenLightModal}
              className="text-xs font-semibold text-[#ffd56a] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add yours
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
