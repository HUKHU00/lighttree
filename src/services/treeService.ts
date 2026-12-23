import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../lib/firebase';
import type { TierId, TreeNode, UserPublicProfile } from '../types/tree';
import { resolveCountryCode } from '../utils/treeLogic';

export async function fetchPublicWishes(): Promise<TreeNode[]> {
  const path = 'wishes';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        authorUid: data.authorUid,
        authorName: data.authorName,
        country: data.country,
        countryCode: data.countryCode,
        tierId: data.tierId as TierId,
        wishMessage: data.wishMessage,
        businessName: data.businessName || undefined,
        websiteUrl: data.websiteUrl || undefined,
        paymentStatus: data.paymentStatus,
        stripeSessionId: data.stripeSessionId || undefined,
        wiseReference: data.wiseReference || undefined,
        x: Number(data.x) || 280,
        y: Number(data.y) || 340,
        createdAt:
          data.createdAt?.toDate?.().toISOString() ?? new Date().toISOString(),
        isUserPlaced: true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function ensureUserProfile(
  uid: string,
  displayName: string,
  email: string | null,
): Promise<UserPublicProfile> {
  const publicPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: data.uid,
        displayName: data.displayName,
        country: data.country,
        bio: data.bio || '',
        totalLights: Number(data.totalLights) || 0,
        totalContributedUsd: Number(data.totalContributedUsd) || 0,
      };
    }

    const safeName = (displayName || 'Tree Patron').trim().slice(0, 60) || 'Tree Patron';
    const newProfile: UserPublicProfile = {
      uid,
      displayName: safeName,
      country: 'United States',
      bio: 'Illuminating the World Tree.',
      totalLights: 0,
      totalContributedUsd: 0,
    };

    await setDoc(ref, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (email) {
      await setDoc(doc(db, 'users', uid, 'private', 'info'), {
        uid,
        email: email.slice(0, 120),
        updatedAt: serverTimestamp(),
      });
    }

    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${publicPath} | ${privatePath}`);
  }
}

export async function updateUserPublicProfile(
  uid: string,
  updates: { displayName: string; country: string; bio: string },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: updates.displayName.trim().slice(0, 60),
      country: updates.country.trim().slice(0, 60),
      bio: updates.bio.trim().slice(0, 200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function persistWishToFirestore(input: {
  wishId: string;
  tierId: TierId;
  authorName: string;
  country: string;
  wishMessage: string;
  businessName?: string;
  websiteUrl?: string;
  paymentStatus: 'paid' | 'test_mode' | 'pending_verification';
  stripeSessionId?: string;
  wiseReference?: string;
  priceUsd: number;
  x: number;
  y: number;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;

  const wishPath = `wishes/${input.wishId}`;
  try {
    const payload: Record<string, unknown> = {
      authorUid: uid,
      authorName: input.authorName.trim().slice(0, 60),
      country: input.country.trim().slice(0, 60),
      countryCode: resolveCountryCode(input.country),
      tierId: input.tierId,
      wishMessage: input.wishMessage.trim().slice(0, 240),
      paymentStatus: input.paymentStatus,
      x: input.x,
      y: input.y,
      createdAt: serverTimestamp(),
    };

    if (input.businessName?.trim()) {
      payload.businessName = input.businessName.trim().slice(0, 80);
    }
    if (input.websiteUrl?.trim()) {
      payload.websiteUrl = input.websiteUrl.trim().slice(0, 200);
    }
    if (input.stripeSessionId?.trim()) {
      payload.stripeSessionId = input.stripeSessionId.trim().slice(0, 140);
    }
    if (input.wiseReference?.trim()) {
      payload.wiseReference = input.wiseReference.trim().slice(0, 140);
    }

    await setDoc(doc(db, 'wishes', input.wishId), payload);

    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      await updateDoc(userRef, {
        totalLights: increment(1),
        totalContributedUsd: increment(input.priceUsd),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        uid,
        displayName:
          (auth.currentUser?.displayName || input.authorName || 'Tree Patron')
            .trim()
            .slice(0, 60) || 'Tree Patron',
        country: input.country.trim().slice(0, 60) || 'United States',
        bio: 'Illuminating the World Tree.',
        totalLights: 1,
        totalContributedUsd: input.priceUsd,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, wishPath);
  }
}
