import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  LogIn,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  hasCustomWiseLink,
  resolveWisePaymentLink,
} from '../config/wise';
import { useAuth } from '../contexts/AuthContext';
import { AVAILABLE_COUNTRIES } from '../data/seedWishes';
import { LEGACY_TIERS, TIER_MAP } from '../data/tiers';
import type { TierId, TreeNode, WishFormErrors } from '../types/tree';
import { validateWishForm } from '../utils/treeLogic';

interface LightWishModalProps {
  isOpen: boolean;
  initialTierId: TierId;
  onClose: () => void;
  onPlaceWish: (data: {
    tierId: TierId;
    authorName: string;
    country: string;
    wishMessage: string;
    businessName?: string;
    websiteUrl?: string;
    paymentStatus: 'paid' | 'test_mode' | 'pending_verification';
    stripeSessionId?: string;
    wiseReference?: string;
  }) => Promise<TreeNode>;
  onFocusPlacedNode: (nodeId: string) => void;
}

function formatUsdAmount(amount: number): string {
  return Number.isInteger(amount) ? `$${amount}.00` : `$${amount.toFixed(2)}`;
}

export function LightWishModal({
  isOpen,
  initialTierId,
  onClose,
  onPlaceWish,
  onFocusPlacedNode,
}: LightWishModalProps) {
  const { user, profile, signInWithGoogle } = useAuth();

  const [tierId, setTierId] = useState<TierId>(initialTierId);
  const [authorName, setAuthorName] = useState('');
  const [country, setCountry] = useState('United States');
  const [wishMessage, setWishMessage] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [wiseReference, setWiseReference] = useState('');
  const [errors, setErrors] = useState<WishFormErrors>({});
  const [wiseError, setWiseError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [step, setStep] = useState<'form' | 'checkout' | 'confirmed'>('form');
  const [submitting, setSubmitting] = useState(false);
  const [placedNode, setPlacedNode] = useState<TreeNode | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTierId(initialTierId);
      setErrors({});
      setWiseError(null);
      setWiseReference('');
      setCopiedLink(false);
      setPlacedNode(null);
      setStep('form');
      if (profile && !authorName) {
        setAuthorName(profile.displayName);
        setCountry(profile.country);
      }
    }
  }, [isOpen, initialTierId]);

  useEffect(() => {
    setCopiedLink(false);
    setWiseError(null);
  }, [tierId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeTier = TIER_MAP[tierId];
  const activeWiseLink = resolveWisePaymentLink(tierId);
  const usingOverride = hasCustomWiseLink(tierId);
  const requiresBusiness =
    tierId === 'business_light' || tierId === 'corporate_sponsor';
  const dedicationLabel = businessName.trim() || authorName.trim();

  const handleContinueToWise = (event: FormEvent) => {
    event.preventDefault();
    setWiseError(null);

    const validationErrors = validateWishForm({
      tierId,
      authorName,
      country,
      wishMessage,
      businessName,
      websiteUrl,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setStep('checkout');
  };

  const handleCopyWiseLink = async () => {
    try {
      await navigator.clipboard.writeText(activeWiseLink);
      setCopiedLink(true);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = activeWiseLink;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedLink(true);
    }
    window.setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleCompleteWisePayment = async () => {
    const trimmedRef = wiseReference.trim();
    if (trimmedRef.length < 2) {
      setWiseError(
        'Please enter your Wise Payment Reference or Sender Name so we can verify your transfer.',
      );
      return;
    }
    if (trimmedRef.length > 140) {
      setWiseError('Reference must be 140 characters or fewer.');
      return;
    }

    setSubmitting(true);
    setWiseError(null);

    try {
      const created = await onPlaceWish({
        tierId,
        authorName: authorName.trim(),
        country: country.trim(),
        wishMessage: wishMessage.trim(),
        businessName: businessName.trim() || undefined,
        websiteUrl: websiteUrl.trim() || undefined,
        paymentStatus: 'pending_verification',
        wiseReference: trimmedRef,
      });

      setPlacedNode(created);
      setAuthorName('');
      setWishMessage('');
      setBusinessName('');
      setWebsiteUrl('');
      setWiseReference('');
      setErrors({});
      setStep('confirmed');
    } catch (error) {
      setWiseError(
        error instanceof Error
          ? error.message
          : 'Unable to save your wish. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020813]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="light-wish-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#07162d] p-6 shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-medium text-[#ffd56a]">
              {step === 'confirmed'
                ? 'Pending Verification'
                : step === 'checkout'
                  ? 'Wise Payment'
                  : 'Illuminate the World Tree'}
            </p>
            <h2
              id="light-wish-dialog-title"
              className="font-display mt-1 text-3xl font-bold text-white"
            >
              {step === 'confirmed'
                ? 'Your Wish Is Saved'
                : step === 'checkout'
                  ? 'Pay with Wise'
                  : 'Place Your Wish or Legacy'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close wish placement dialog"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-white/15 text-slate-300 hover:bg-white/5 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {step === 'confirmed' && placedNode && (
          <div className="py-6">
            <div className="rounded-xl border border-[#ffd56a]/40 bg-[#0b1f3d] p-5">
              <div className="flex flex-wrap items-center gap-2 text-amber-300">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span className="text-sm font-semibold">
                  Pending Verification · {TIER_MAP[placedNode.tierId].name} (
                  {TIER_MAP[placedNode.tierId].priceLabel})
                </span>
              </div>

              <h3 className="font-display mt-4 text-2xl font-bold text-white">
                {placedNode.businessName || placedNode.authorName}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-200">
                “{placedNode.wishMessage}”
              </p>

              <dl className="mt-4 space-y-1.5 border-t border-white/10 pt-3 text-xs">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Country</dt>
                  <dd className="text-slate-200">{placedNode.country}</dd>
                </div>
                {placedNode.wiseReference && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-400">Wise Reference</dt>
                    <dd className="text-[#ffd56a]">{placedNode.wiseReference}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Saved To</dt>
                  <dd className="text-slate-200">
                    {user ? 'Your Account (Firestore)' : 'This Browser (localStorage)'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setPlacedNode(null);
                  setStep('form');
                }}
                className="min-h-[44px] rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/5 cursor-pointer"
              >
                Light Another Wish
              </button>
              <button
                type="button"
                onClick={() => {
                  onFocusPlacedNode(placedNode.id);
                  onClose();
                }}
                className="min-h-[44px] rounded-xl bg-[#ff5b3d] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ff6e54] cursor-pointer"
              >
                View My Light on the Tree
              </button>
            </div>
          </div>
        )}

        {step === 'checkout' && (
          <div className="mt-5 space-y-5">
            {/* Tabbed Wise Tier Amount Selector */}
            <div>
              <p className="mb-2 text-xs font-medium text-slate-400">
                Choose your contribution tier
              </p>
              <div
                role="tablist"
                aria-label="Wise payment tier amounts"
                className="grid grid-cols-4 gap-1.5 rounded-xl border border-white/10 bg-[#051022] p-1.5 sm:grid-cols-7"
              >
                {LEGACY_TIERS.map((tier) => {
                  const isActive = tier.id === tierId;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`${tier.name} — ${tier.priceLabel}`}
                      onClick={() => setTierId(tier.id)}
                      className={`min-h-[40px] rounded-lg px-2 py-1.5 text-center text-xs font-semibold tabular-nums transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd56a] ${
                        isActive
                          ? 'bg-[#ffd56a] text-[#051022]'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {tier.priceLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Tier Wise Payment Panel */}
            <div
              role="tabpanel"
              aria-label={`${activeTier.name} Wise payment details`}
              className="rounded-xl border border-white/12 bg-[#051022] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Wallet className="h-4 w-4 text-[#ffd56a]" />
                  <span>{activeTier.name}</span>
                </div>
                <span
                  data-testid="wise-active-amount"
                  className="font-mono-tabular text-2xl font-bold text-[#ffd56a]"
                >
                  {formatUsdAmount(activeTier.price)} USD
                </span>
              </div>

              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Wish Name</dt>
                  <dd className="font-medium text-white">{dedicationLabel}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Country</dt>
                  <dd className="text-slate-200">{country}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-400">Placement Zone</dt>
                  <dd className="text-right text-[#ffd56a]">
                    {activeTier.placementSummary}
                  </dd>
                </div>
              </dl>

              {/* Wise Payment Actions */}
              <div className="mt-5 rounded-lg border border-white/10 bg-[#07162d] p-4">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                  <a
                    href={activeWiseLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="pay-with-wise-link"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#9fe870] px-5 py-2.5 text-sm font-bold text-[#163300] transition-colors hover:bg-[#b2f08a] whitespace-nowrap sm:flex-1 sm:w-auto"
                  >
                    Pay with Wise ({activeTier.priceLabel})
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyWiseLink}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#051022] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-[#ffd56a]/50 hover:text-white cursor-pointer whitespace-nowrap sm:w-auto"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-300" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy Link
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  Please send{' '}
                  <span className="font-semibold text-[#ffd56a]">
                    {formatUsdAmount(activeTier.price)} USD
                  </span>{' '}
                  via Wise and include your{' '}
                  <span className="font-semibold text-white">
                    Wish Name / Email
                  </span>{' '}
                  in the Wise payment note (e.g.{' '}
                  <span className="text-slate-200">
                    “{dedicationLabel} — {activeTier.priceLabel}”
                  </span>
                  ).
                </p>

                <p className="mt-2 truncate font-mono text-[11px] text-slate-400">
                  {activeWiseLink}
                  {usingOverride ? ' (tier link)' : ''}
                </p>
              </div>

              {requiresBusiness && (!businessName.trim() || !websiteUrl.trim()) && (
                <p className="mt-3 rounded-lg border border-amber-400/25 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
                  Want your business linked in the Sponsors Directory? Click{' '}
                  <button
                    type="button"
                    onClick={() => setStep('form')}
                    className="font-semibold underline cursor-pointer"
                  >
                    Edit Details
                  </button>{' '}
                  to add your business name and website URL.
                </p>
              )}

              {/* Reference Input */}
              <div className="mt-5">
                <label
                  htmlFor="wise-reference"
                  className="block text-sm font-medium text-slate-200"
                >
                  Wise Payment Reference / Sender Name
                </label>
                <input
                  id="wise-reference"
                  type="text"
                  maxLength={140}
                  value={wiseReference}
                  onChange={(e) => {
                    setWiseReference(e.target.value);
                    if (wiseError) setWiseError(null);
                  }}
                  placeholder="e.g. Alex Rivera or #12345678"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#07162d] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#ffd56a] focus:outline-none"
                />
                <p className="mt-1.5 text-xs text-slate-400">
                  Your wish will be saved with status{' '}
                  <span className="font-medium text-amber-300">
                    Pending Verification
                  </span>{' '}
                  to {user ? 'your Firestore account' : 'this browser (guest mode)'}.
                </p>
              </div>
            </div>

            {wiseError && (
              <p className="text-xs text-rose-400" role="alert">
                {wiseError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="min-h-[44px] rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-white/5 cursor-pointer"
              >
                Edit Details
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleCompleteWisePayment}
                className="min-h-[44px] rounded-xl bg-[#ff5b3d] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ff6e54] disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? 'Saving Wish...'
                  : 'I have completed the payment'}
              </button>
            </div>
          </div>
        )}

        {step === 'form' && (
          <form
            onSubmit={handleContinueToWise}
            noValidate
            className="mt-5 space-y-5"
          >
            {!user && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#051022] px-4 py-3 text-xs text-slate-300">
                <span>
                  Sign in with Google to link this light permanently to your
                  profile.
                </span>
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#ffd56a] hover:underline cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Sign In
                </button>
              </div>
            )}

            {/* Tier Selector */}
            <div>
              <label
                htmlFor="tier-select"
                className="block text-sm font-medium text-slate-200"
              >
                Select Legacy Tier
              </label>
              <select
                id="tier-select"
                value={tierId}
                onChange={(e) => {
                  setTierId(e.target.value as TierId);
                  setErrors({});
                }}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#051022] px-3.5 text-sm text-white focus:border-[#ffd56a] focus:outline-none"
              >
                {LEGACY_TIERS.map((tier) => (
                  <option key={tier.id} value={tier.id}>
                    {tier.name} — {tier.priceLabel} ({tier.placementSummary})
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-slate-400">
                {activeTier.shortDescription} Placed in{' '}
                <span className="text-[#ffd56a]">
                  {activeTier.placementSummary}
                </span>
                .
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="author-name"
                  className="block text-sm font-medium text-slate-200"
                >
                  Your Name or Family Name
                </label>
                <input
                  id="author-name"
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g. Elena & Mateo"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#051022] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#ffd56a] focus:outline-none"
                />
                {errors.authorName && (
                  <p className="mt-1 text-xs text-rose-400" role="alert">
                    {errors.authorName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="wish-country"
                  className="block text-sm font-medium text-slate-200"
                >
                  Country
                </label>
                <select
                  id="wish-country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#051022] px-3.5 text-sm text-white focus:border-[#ffd56a] focus:outline-none"
                >
                  {AVAILABLE_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.country && (
                  <p className="mt-1 text-xs text-rose-400" role="alert">
                    {errors.country}
                  </p>
                )}
              </div>
            </div>

            {activeTier.supportsWebsite && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="business-name"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Business or Organization Name{' '}
                    {!requiresBusiness && (
                      <span className="text-xs text-slate-400">(Optional)</span>
                    )}
                  </label>
                  <input
                    id="business-name"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Northern Hearth Studio"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#051022] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#ffd56a] focus:outline-none"
                  />
                  {errors.businessName && (
                    <p className="mt-1 text-xs text-rose-400" role="alert">
                      {errors.businessName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="website-url"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Website Link{' '}
                    {!requiresBusiness && (
                      <span className="text-xs text-slate-400">(Optional)</span>
                    )}
                  </label>
                  <input
                    id="website-url"
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#051022] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#ffd56a] focus:outline-none"
                  />
                  {errors.websiteUrl && (
                    <p className="mt-1 text-xs text-rose-400" role="alert">
                      {errors.websiteUrl}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="wish-message"
                  className="block text-sm font-medium text-slate-200"
                >
                  Your Wish or Legacy Inscription
                </label>
                <span className="tabular-nums text-xs text-slate-400">
                  {wishMessage.length}/240
                </span>
              </div>
              <textarea
                id="wish-message"
                rows={3}
                maxLength={240}
                value={wishMessage}
                onChange={(e) => setWishMessage(e.target.value)}
                placeholder="Write a wish, dedication, or legacy message for the tree..."
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#051022] p-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#ffd56a] focus:outline-none"
              />
              {errors.wishMessage && (
                <p className="mt-1 text-xs text-rose-400" role="alert">
                  {errors.wishMessage}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
              <div>
                <span className="text-xs text-slate-400">Selected tier</span>
                <div className="font-mono-tabular text-lg font-bold text-[#ffd56a]">
                  {activeTier.name} · {activeTier.priceLabel}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-white/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#ff5b3d] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ff6e54] cursor-pointer"
                >
                  Continue to Wise ({activeTier.priceLabel})
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
