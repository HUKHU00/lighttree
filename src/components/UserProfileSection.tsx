import { Check, LogIn, LogOut, UserCheck } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { AVAILABLE_COUNTRIES } from '../data/seedWishes';
import { TIER_MAP } from '../data/tiers';
import type { TreeNode } from '../types/tree';
import { formatUsdCompact } from '../utils/treeLogic';

interface UserProfileSectionProps {
  allNodes: TreeNode[];
  onLocateNode: (nodeId: string) => void;
  onOpenLightModal: () => void;
}

export function UserProfileSection({
  allNodes,
  onLocateNode,
  onOpenLightModal,
}: UserProfileSectionProps) {
  const {
    authReady,
    user,
    profile,
    authError,
    signInWithGoogle,
    signOutUser,
    saveProfile,
  } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [country, setCountry] = useState('United States');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setCountry(profile.country);
      setBio(profile.bio);
    }
  }, [profile]);

  const myNodes = useMemo(() => {
    if (!user) {
      return allNodes.filter((n) => n.isUserPlaced);
    }
    return allNodes.filter(
      (n) => n.authorUid === user.uid || (n.isUserPlaced && !n.authorUid),
    );
  }, [allNodes, user]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavedNotice(false);

    if (displayName.trim().length < 2 || displayName.trim().length > 60) {
      setFormError('Display name must be between 2 and 60 characters.');
      return;
    }
    if (bio.trim().length > 200) {
      setFormError('Bio must be 200 characters or fewer.');
      return;
    }

    setSaving(true);
    try {
      await saveProfile({ displayName, country, bio });
      setSavedNotice(true);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to save profile.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      id="user-profile"
      className="border-t border-white/10 bg-[#041022] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#ffd56a]">
              Patron Account &amp; Personal Lights
            </p>
            <h2 className="font-display text-balance mt-2 text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Your Tree Profile
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Sign in with Google to save your profile, sync your illuminated
              wishes across devices, and manage your public dedication details.
            </p>
          </div>

          {authReady && user ? (
            <button
              type="button"
              onClick={signOutUser}
              className="inline-flex min-h-[42px] items-center gap-2 self-start rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/5 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={!authReady}
              className="inline-flex min-h-[44px] items-center gap-2 self-start rounded-xl bg-[#ffd56a] px-5 py-2.5 text-sm font-bold text-[#051022] hover:bg-[#ffe394] disabled:opacity-50 cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              Sign In with Google
            </button>
          )}
        </div>

        {authError && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-rose-400/30 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
          >
            {authError}
          </p>
        )}

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Profile Form or Sign-In Invitation */}
          <div className="lg:col-span-5 rounded-2xl border border-white/12 bg-[#071832] p-6">
            {user && profile ? (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#ffd56a]/40 bg-[#0b2345] text-[#ffd56a]">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-base font-semibold text-white">
                      {profile.displayName}
                    </div>
                    <div className="text-xs text-slate-400">
                      {profile.country} ·{' '}
                      <span className="font-mono-tabular text-[#ffd56a]">
                        {profile.totalLights} lights ·{' '}
                        {formatUsdCompact(profile.totalContributedUsd)}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="profile-display-name"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Public Display Name
                  </label>
                  <input
                    id="profile-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/15 bg-[#051022] px-3.5 text-sm text-white focus:border-[#ffd56a] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-country"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Home Country
                  </label>
                  <select
                    id="profile-country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/15 bg-[#051022] px-3.5 text-sm text-white focus:border-[#ffd56a] focus:outline-none"
                  >
                    {AVAILABLE_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="profile-bio"
                    className="block text-sm font-medium text-slate-200"
                  >
                    Public Dedication Bio
                  </label>
                  <textarea
                    id="profile-bio"
                    rows={3}
                    maxLength={200}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#051022] p-3 text-sm text-white focus:border-[#ffd56a] focus:outline-none"
                  />
                </div>

                {formError && (
                  <p className="text-xs text-rose-400" role="alert">
                    {formError}
                  </p>
                )}

                {savedNotice && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
                    <Check className="h-4 w-4" /> Profile saved to your account.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] w-full rounded-xl bg-[#ff5b3d] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ff6e54] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving Profile...' : 'Save Profile'}
                </button>
              </form>
            ) : (
              <div className="flex flex-col justify-between gap-5 py-2">
                <div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    Sync Your Legacy Across Devices
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    When signed in, every wish, star, or corporate branch you
                    light is linked to your profile in Firestore while keeping
                    your email private.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={signInWithGoogle}
                  disabled={!authReady}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#ffd56a] px-5 py-2.5 text-sm font-bold text-[#051022] hover:bg-[#ffe394] cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  Continue with Google
                </button>
              </div>
            )}
          </div>

          {/* Right: User's Placed Lights */}
          <div className="lg:col-span-7 rounded-2xl border border-white/12 bg-[#071832] p-6">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  Your Illuminated Lights
                </h3>
                <p className="text-xs text-slate-400">
                  Wishes and stars placed from this account or session.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenLightModal}
                className="min-h-[38px] rounded-lg border border-[#ffd56a]/50 px-3.5 py-1.5 text-xs font-semibold text-[#ffd56a] hover:bg-[#ffd56a] hover:text-[#051022] cursor-pointer whitespace-nowrap"
              >
                Add New Light
              </button>
            </div>

            {myNodes.length > 0 ? (
              <div className="mt-4 space-y-3">
                {myNodes.map((node) => {
                  const tier = TIER_MAP[node.tierId];
                  return (
                    <div
                      key={node.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#051226] p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span className="font-semibold text-[#ffd56a]">
                            {tier.name} ({tier.priceLabel})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{node.country}</span>
                          {node.paymentStatus && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  node.paymentStatus === 'pending_verification'
                                    ? 'text-amber-300'
                                    : 'text-emerald-300'
                                }
                              >
                                {node.paymentStatus === 'pending_verification'
                                  ? 'Pending Verification'
                                  : node.paymentStatus === 'paid'
                                    ? 'Stripe Verified'
                                    : 'Placed'}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="mt-1 text-sm font-semibold text-white">
                          {node.businessName || node.authorName}
                        </div>
                        <p className="mt-1 text-xs text-slate-300">
                          “{node.wishMessage}”
                        </p>
                        {node.wiseReference && (
                          <p className="mt-1 text-[11px] text-slate-400">
                            Wise Ref: {node.wiseReference}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onLocateNode(node.id)}
                        className="min-h-[36px] self-start sm:self-center rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-[#ffd56a] hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Locate on Tree
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 text-center">
                <p className="text-sm text-slate-300">
                  You haven&apos;t placed a light on the tree yet.
                </p>
                <button
                  type="button"
                  onClick={onOpenLightModal}
                  className="mt-4 min-h-[42px] rounded-xl bg-[#ff5b3d] px-5 py-2 text-sm font-semibold text-white hover:bg-[#ff6e54] cursor-pointer"
                >
                  Light My First Wish
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
