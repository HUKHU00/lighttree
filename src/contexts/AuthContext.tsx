import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  auth,
  googleProvider,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  ensureUserProfile,
  updateUserPublicProfile,
} from '../services/treeService';
import type { UserPublicProfile } from '../types/tree';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserPublicProfile | null;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  saveProfile: (updates: {
    displayName: string;
    country: string;
    bio: string;
  }) => Promise<void>;
  refreshProfileTotals: (addedPriceUsd: number) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserPublicProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    testFirestoreConnection();

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const loaded = await ensureUserProfile(
            nextUser.uid,
            nextUser.displayName || 'Tree Patron',
            nextUser.email,
          );
          setProfile(loaded);
        } catch {
          // Keep profile null if rules/offline fail gracefully
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unable to sign in.';
      setAuthError(msg);
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    await signOut(auth);
    setProfile(null);
  };

  const saveProfile = async (updates: {
    displayName: string;
    country: string;
    bio: string;
  }) => {
    if (!user) return;
    await updateUserPublicProfile(user.uid, updates);
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            displayName: updates.displayName.trim(),
            country: updates.country.trim(),
            bio: updates.bio.trim(),
          }
        : prev,
    );
  };

  const refreshProfileTotals = (addedPriceUsd: number) => {
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            totalLights: prev.totalLights + 1,
            totalContributedUsd:
              Math.round((prev.totalContributedUsd + addedPriceUsd) * 100) / 100,
          }
        : prev,
    );
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        authError,
        signInWithGoogle,
        signOutUser,
        saveProfile,
        refreshProfileTotals,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
