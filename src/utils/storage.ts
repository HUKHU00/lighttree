import type { TreeNode } from '../types/tree';

const STORAGE_KEY = 'ltwt_user_wishes_v1';

export function loadUserWishes(): TreeNode[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is TreeNode =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.authorName === 'string' &&
        typeof item.tierId === 'string' &&
        typeof item.x === 'number' &&
        typeof item.y === 'number',
    );
  } catch {
    return [];
  }
}

export function saveUserWishes(wishes: TreeNode[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
