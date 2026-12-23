import { useEffect, useMemo, useState } from 'react';
import { Footer } from './components/Footer';
import { HallOfFameSection } from './components/HallOfFameSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { LeaderboardSection } from './components/LeaderboardSection';
import { LightWishModal } from './components/LightWishModal';
import { PricingTiersSection } from './components/PricingTiersSection';
import { SnowfallOverlay } from './components/SnowfallOverlay';
import { SponsorsSection } from './components/SponsorsSection';
import { UserProfileSection } from './components/UserProfileSection';
import { VipSkyZoneSection } from './components/VipSkyZoneSection';
import type { TreeCameraTarget } from './components/WorldTreeCanvas';
import { useAuth } from './contexts/AuthContext';
import {
  BASE_COUNTRY_LEADERBOARD,
  BASE_GLOBAL_STATS,
  SEED_TREE_NODES,
} from './data/seedWishes';
import { TIER_MAP } from './data/tiers';
import { verifyCheckoutSession } from './services/stripeService';
import {
  fetchPublicWishes,
  persistWishToFirestore,
} from './services/treeService';
import type { TierId, TreeFilterCategory, TreeNode } from './types/tree';
import { loadUserWishes, saveUserWishes } from './utils/storage';
import {
  assignTreeCoordinates,
  calculateGlobalStats,
  computeCountryLeaderboard,
  filterTreeNodes,
  resolveCountryCode,
} from './utils/treeLogic';

const PENDING_DRAFT_KEY = 'ltwt_pending_stripe_draft_v1';

export default function App() {
  const { user, authReady, refreshProfileTotals } = useAuth();

  const [localWishes, setLocalWishes] = useState<TreeNode[]>(() => loadUserWishes());
  const [cloudWishes, setCloudWishes] = useState<TreeNode[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    SEED_TREE_NODES[2].id,
  );
  const [filterCategory, setFilterCategory] = useState<TreeFilterCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [snowEnabled, setSnowEnabled] = useState(true);
  const [cameraTarget, setCameraTarget] = useState<TreeCameraTarget | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTierId, setModalTierId] = useState<TierId>('golden_star');

  useEffect(() => {
    saveUserWishes(localWishes);
  }, [localWishes]);

  // Load public wishes from Firestore on startup
  useEffect(() => {
    let active = true;
    fetchPublicWishes()
      .then((rows) => {
        if (active && rows.length > 0) {
          setCloudWishes(rows);
        }
      })
      .catch(() => {
        // Seed + local wishes remain available if Firestore query fails
      });
    return () => {
      active = false;
    };
  }, []);

  // Merge cloud + local wishes without duplicates
  const userPlacedWishes = useMemo(() => {
    const byId = new Map<string, TreeNode>();
    for (const w of cloudWishes) byId.set(w.id, w);
    for (const w of localWishes) {
      if (!byId.has(w.id)) byId.set(w.id, w);
    }
    return Array.from(byId.values());
  }, [cloudWishes, localWishes]);

  const allNodes = useMemo(
    () => [...userPlacedWishes, ...SEED_TREE_NODES],
    [userPlacedWishes],
  );

  const visibleTreeNodes = useMemo(
    () => filterTreeNodes(allNodes, filterCategory, searchQuery),
    [allNodes, filterCategory, searchQuery],
  );

  const globalStats = useMemo(
    () =>
      calculateGlobalStats(
        BASE_GLOBAL_STATS,
        BASE_COUNTRY_LEADERBOARD,
        userPlacedWishes,
      ),
    [userPlacedWishes],
  );

  const countryLeaderboard = useMemo(
    () => computeCountryLeaderboard(BASE_COUNTRY_LEADERBOARD, userPlacedWishes),
    [userPlacedWishes],
  );

  const handleOpenModal = (tierId: TierId = 'golden_star') => {
    setModalTierId(tierId);
    setModalOpen(true);
  };

  const handlePlaceWish = async (input: {
    tierId: TierId;
    authorName: string;
    country: string;
    wishMessage: string;
    businessName?: string;
    websiteUrl?: string;
    paymentStatus: 'paid' | 'test_mode' | 'pending_verification';
    stripeSessionId?: string;
    wiseReference?: string;
  }): Promise<TreeNode> => {
    const coords = assignTreeCoordinates(
      input.tierId,
      SEED_TREE_NODES.length + userPlacedWishes.length + 1,
    );
    const wishId = `wish_${Date.now()}_${userPlacedWishes.length + 1}`;
    const tier = TIER_MAP[input.tierId];

    const newNode: TreeNode = {
      id: wishId,
      authorUid: user?.uid,
      authorName: input.authorName,
      country: input.country,
      countryCode: resolveCountryCode(input.country),
      tierId: input.tierId,
      wishMessage: input.wishMessage,
      businessName: input.businessName,
      websiteUrl: input.websiteUrl,
      paymentStatus: input.paymentStatus,
      stripeSessionId: input.stripeSessionId,
      wiseReference: input.wiseReference,
      createdAt: new Date().toISOString(),
      x: coords.x,
      y: coords.y,
      isUserPlaced: true,
    };

    if (user) {
      await persistWishToFirestore({
        wishId,
        tierId: input.tierId,
        authorName: input.authorName,
        country: input.country,
        wishMessage: input.wishMessage,
        businessName: input.businessName,
        websiteUrl: input.websiteUrl,
        paymentStatus: input.paymentStatus,
        stripeSessionId: input.stripeSessionId,
        wiseReference: input.wiseReference,
        priceUsd: tier.price,
        x: coords.x,
        y: coords.y,
      });
      refreshProfileTotals(tier.price);
      setCloudWishes((prev) => [newNode, ...prev]);
    } else {
      setLocalWishes((prev) => [newNode, ...prev]);
    }

    setFilterCategory('all');
    setSearchQuery('');
    setSelectedNodeId(newNode.id);
    return newNode;
  };

  // Handle Stripe Checkout return redirect (?stripe_session_id=...)
  useEffect(() => {
    if (!authReady) return;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('stripe_session_id');
    if (!sessionId) return;

    const rawDraft = window.sessionStorage.getItem(PENDING_DRAFT_KEY);
    if (!rawDraft) return;

    try {
      const draft = JSON.parse(rawDraft) as {
        sessionId: string;
        tierId: TierId;
        authorName: string;
        country: string;
        wishMessage: string;
        businessName?: string;
        websiteUrl?: string;
      };
      if (draft.sessionId !== sessionId) return;

      verifyCheckoutSession(sessionId).then(async (res) => {
        if (!res.verified) return;
        window.sessionStorage.removeItem(PENDING_DRAFT_KEY);
        await handlePlaceWish({
          tierId: draft.tierId,
          authorName: draft.authorName,
          country: draft.country,
          wishMessage: draft.wishMessage,
          businessName: draft.businessName,
          websiteUrl: draft.websiteUrl,
          paymentStatus: 'paid',
          stripeSessionId: sessionId,
        });
        window.history.replaceState({}, '', window.location.pathname);
      });
    } catch {
      // Ignore malformed draft
    }
  }, [authReady, user]);

  const handleLocateOnTree = (nodeId: string) => {
    const target = allNodes.find((n) => n.id === nodeId);
    setFilterCategory('all');
    setSearchQuery('');
    setSelectedNodeId(nodeId);

    if (target) {
      const zoom = 1.9;
      const panX = Math.round((280 - target.x) * 0.7);
      const panY = Math.round((330 - target.y) * 0.7);
      setCameraTarget({ zoom, panX, panY, nonce: Date.now() });
    }

    const treeEl = document.getElementById('tree-showcase');
    if (treeEl) {
      treeEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleZoomToSkyZone = () => {
    setFilterCategory('sky_vip');
    setSearchQuery('');
    setCameraTarget({ zoom: 2.1, panX: 0, panY: 185, nonce: Date.now() });
    const treeEl = document.getElementById('tree-showcase');
    if (treeEl) {
      treeEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      id="top"
      className="relative min-h-screen bg-gradient-to-b from-[#061326] via-[#081f3d] to-[#04101f] text-slate-100"
    >
      <SnowfallOverlay enabled={snowEnabled} />

      <Header onOpenLightModal={() => handleOpenModal('golden_star')} />

      <main className="relative z-10">
        <HeroSection
          stats={globalStats}
          nodes={visibleTreeNodes}
          selectedNodeId={selectedNodeId}
          onSelectNode={setSelectedNodeId}
          filterCategory={filterCategory}
          onFilterChange={setFilterCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenLightModal={() => handleOpenModal('golden_star')}
          snowEnabled={snowEnabled}
          onToggleSnow={() => setSnowEnabled((prev) => !prev)}
          cameraTarget={cameraTarget}
        />

        <VipSkyZoneSection
          nodes={allNodes}
          onZoomToSkyZone={handleZoomToSkyZone}
          onLocateNode={handleLocateOnTree}
          onClaimTier={handleOpenModal}
        />

        <PricingTiersSection onSelectTier={handleOpenModal} />

        <LeaderboardSection countries={countryLeaderboard} />

        <HallOfFameSection
          nodes={allNodes}
          onLocateOnTree={handleLocateOnTree}
          onClaimLegacy={handleOpenModal}
        />

        <SponsorsSection
          nodes={allNodes}
          onLocateOnTree={handleLocateOnTree}
          onOpenSponsorModal={handleOpenModal}
        />

        <UserProfileSection
          allNodes={allNodes}
          onLocateNode={handleLocateOnTree}
          onOpenLightModal={() => handleOpenModal('golden_star')}
        />
      </main>

      <Footer />

      <LightWishModal
        isOpen={modalOpen}
        initialTierId={modalTierId}
        onClose={() => setModalOpen(false)}
        onPlaceWish={handlePlaceWish}
        onFocusPlacedNode={handleLocateOnTree}
      />
    </div>
  );
}
