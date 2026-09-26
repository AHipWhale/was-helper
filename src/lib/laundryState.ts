import type { TextileItem } from '../types.ts';

// State transitions between closet and basket. Each returns the fields to
// change, so callers can write them with a single partial update.

export type LaundryPatch = Partial<Pick<TextileItem, 'isDirty' | 'wearCount' | 'lastWashedAt'>>;

export function markWorn(item: Pick<TextileItem, 'wearCount'>): LaundryPatch {
  return { wearCount: item.wearCount + 1 };
}

export function moveToBasket(): LaundryPatch {
  return { isDirty: true };
}

// Back to the closet without washing, e.g. put in the basket by mistake.
// The wear count is kept because the item has not been washed.
export function moveToCloset(): LaundryPatch {
  return { isDirty: false };
}

// Washed, or refreshed for towels and bedding (SPEC.md §4.5).
export function markWashed(now: number): LaundryPatch {
  return { isDirty: false, wearCount: 0, lastWashedAt: now };
}
