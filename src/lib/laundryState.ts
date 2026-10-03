import type { Category, TextileItem } from '../types.ts';

// State transitions between closet and basket. Each returns the fields to
// change, so callers can write them with a single partial update.

export type LaundryPatch = Partial<Pick<TextileItem, 'isDirty' | 'wearCount' | 'lastWashedAt'>>;

// Categories that go into the basket after one wear unless the item says
// otherwise. Derived, never stored, so existing items get it without a
// migration (DECISIONS.md).
const DEFAULT_WEARS_BEFORE_WASH: Partial<Record<Category, number>> = { socks: 1, underwear: 1 };

export function defaultWearsBeforeWash(category: Category): number | undefined {
  return DEFAULT_WEARS_BEFORE_WASH[category];
}

// The wear count at which this item goes into the basket by itself, or
// undefined when it never does. The item's own value wins; 0 switches the
// automation off.
export function wearsBeforeWash(item: Pick<TextileItem, 'category' | 'wearsBeforeWash'>): number | undefined {
  const threshold = item.wearsBeforeWash ?? defaultWearsBeforeWash(item.category);
  return threshold && threshold > 0 ? threshold : undefined;
}

// Worn once more. When the new wear count reaches the item's threshold, the
// item also goes into the basket. An item already in the basket stays there;
// isDirty is only ever set from false to true here.
export function markWorn(
  item: Pick<TextileItem, 'wearCount' | 'isDirty' | 'category' | 'wearsBeforeWash'>,
): LaundryPatch {
  const wearCount = item.wearCount + 1;
  const threshold = wearsBeforeWash(item);
  const toBasket = !item.isDirty && threshold !== undefined && wearCount >= threshold;
  return toBasket ? { wearCount, isDirty: true } : { wearCount };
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
