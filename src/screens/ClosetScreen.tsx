import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ChoiceChips } from '../components/ChoiceChips';
import { ColorSwatch } from '../components/ColorSwatch';
import { BackupReminder, InstallNotice, RefreshClearedNotice } from '../components/Notices';
import { GroupRow } from '../components/GroupRow';
import { PhotoViewer } from '../components/PhotoViewer';
import { ScreenHeader } from '../components/ScreenHeader';
import { Thumbnail } from '../components/Thumbnail';
import { db } from '../db';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { categoryLabels, colorGroupLabels, nl } from '../i18n/nl';
import {
  clearFilters,
  filterItems,
  groupByCategory,
  hasActiveFilter,
  type ItemFilter,
  type ItemSort,
} from '../lib/itemFilter';
import { groupCopies } from '../lib/groups';
import { moveToBasket, moveToCloset } from '../lib/laundryState';
import { patchLaundry } from '../items';
import { BasketIcon } from '../components/icons';
import { CATEGORIES, COLOR_GROUPS, type Category, type ColorGroup, type TextileItem } from '../types';

// Filters and view choices live in the URL so they survive opening an item and
// going back. Defaults (newest first, not grouped) are left out of the URL.
function useFilter(): [ItemFilter, (patch: Partial<ItemFilter>) => void] {
  const [params, setParams] = useSearchParams();
  const color = params.get('color');
  const category = params.get('category');
  const state = params.get('state');
  const filter: ItemFilter = {
    query: params.get('q') ?? '',
    colorGroup: COLOR_GROUPS.includes(color as ColorGroup) ? (color as ColorGroup) : null,
    category: CATEGORIES.includes(category as Category) ? (category as Category) : null,
    dirty: state === 'dirty' ? true : state === 'clean' ? false : null,
    sort: params.get('sort') === 'name' ? 'name' : 'newest',
    groupByCategory: params.get('group') === 'category',
  };
  const update = (patch: Partial<ItemFilter>) => {
    const next = { ...filter, ...patch };
    const search = new URLSearchParams();
    if (next.query) search.set('q', next.query);
    if (next.colorGroup) search.set('color', next.colorGroup);
    if (next.category) search.set('category', next.category);
    if (next.dirty !== null) search.set('state', next.dirty ? 'dirty' : 'clean');
    if (next.sort === 'name') search.set('sort', 'name');
    if (next.groupByCategory) search.set('group', 'category');
    setParams(search, { replace: true });
  };
  return [filter, update];
}

export function ClosetScreen() {
  const items = useLiveQuery(() => db.items.toArray());
  const [filter, setFilter] = useFilter();
  const visible = items ? filterItems(items, filter) : [];
  const hasFilter = hasActiveFilter(filter);
  const [enlarged, setEnlarged] = useState<TextileItem>();
  const closeViewer = useCallback(() => setEnlarged(undefined), []);

  return (
    <>
      <ScreenHeader title={nl.closet.title}>
        {items && <span className="text-sm text-sky-100">{nl.closet.count(items.length)}</span>}
      </ScreenHeader>

      <main className="mx-auto max-w-lg px-4 pt-3 pb-44">
        <div className="flex flex-col gap-3 not-empty:mb-3">
          <InstallNotice />
          <RefreshClearedNotice />
          <BackupReminder />
        </div>
        {items && items.length > 0 && (
          <div className="flex flex-col gap-3">
            <input
              type="search"
              value={filter.query}
              onChange={(e) => setFilter({ query: e.target.value })}
              placeholder={nl.closet.searchPlaceholder}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base"
            />
            <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
              <div className="w-max">
                <ChoiceChips
                  label={nl.form.colorGroup}
                  options={COLOR_GROUPS.map((c) => ({
                    value: c,
                    label: (
                      <>
                        <ColorSwatch colorGroup={c} />
                        {colorGroupLabels[c]}
                      </>
                    ),
                  }))}
                  value={filter.colorGroup ?? undefined}
                  onChange={(colorGroup) => setFilter({ colorGroup })}
                  onClear={() => setFilter({ colorGroup: null })}
                />
              </div>
            </div>
            <ChoiceChips
              label={nl.closet.all}
              options={[
                { value: null, label: nl.closet.all },
                { value: false, label: nl.closet.clean },
                { value: true, label: nl.closet.dirty },
              ]}
              value={filter.dirty}
              onChange={(dirty) => setFilter({ dirty })}
            />
            <select
              value={filter.category ?? ''}
              onChange={(e) => setFilter({ category: (e.target.value || null) as Category | null })}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base"
            >
              <option value="">{nl.closet.allCategories}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {categoryLabels[c]}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ChoiceChips
                label={nl.closet.sortLabel}
                options={SORT_OPTIONS}
                value={filter.sort}
                onChange={(sort) => setFilter({ sort })}
              />
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={filter.groupByCategory}
                  onChange={(e) => setFilter({ groupByCategory: e.target.checked })}
                  className="size-5 accent-sky-700"
                />
                {nl.closet.groupByCategory}
              </label>
            </div>
          </div>
        )}

        {items && items.length === 0 && (
          <div className="flex flex-col items-center gap-2 pt-24 text-center">
            <p className="text-lg font-medium">{nl.closet.emptyTitle}</p>
            <p className="text-slate-500">{nl.closet.emptyBody}</p>
          </div>
        )}

        {items && items.length > 0 && visible.length === 0 && (
          <div className="flex flex-col items-center gap-3 pt-12 text-center text-slate-500">
            <p>{nl.closet.noMatches}</p>
            {hasFilter && (
              <button
                type="button"
                onClick={() => setFilter(clearFilters(filter))}
                className="min-h-11 font-medium text-sky-700"
              >
                {nl.closet.clearFilters}
              </button>
            )}
          </div>
        )}

        {filter.groupByCategory ? (
          groupByCategory(visible).map((group) => (
            <section key={group.category} className="mt-5">
              <h2 className="mb-2 flex items-baseline justify-between px-1 text-sm font-semibold text-slate-600">
                {categoryLabels[group.category]}
                <span className="font-normal text-slate-400">{nl.closet.count(group.items.length)}</span>
              </h2>
              <ItemList items={group.items} sort={filter.sort} onEnlarge={setEnlarged} />
            </section>
          ))
        ) : (
          <div className="mt-3">
            <ItemList items={visible} sort={filter.sort} onEnlarge={setEnlarged} />
          </div>
        )}
      </main>

      <Link
        to="/items/new"
        aria-label={nl.closet.add}
        className="fixed right-5 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-10 flex size-16 items-center justify-center rounded-full bg-sky-700 text-white shadow-lg active:bg-sky-800"
      >
        <svg viewBox="0 0 24 24" className="size-8" aria-hidden>
          <path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" d="M12 5v14M5 12h14" />
        </svg>
      </Link>

      {enlarged?.photo && <PhotoViewer photo={enlarged.photo} name={enlarged.name} onClose={closeViewer} />}
    </>
  );
}

const SORT_OPTIONS: { value: ItemSort; label: string }[] = [
  { value: 'newest', label: nl.closet.sortNewest },
  { value: 'name', label: nl.closet.sortName },
];

// Copies of the same item are shown as one card (src/lib/groups.ts).
function ItemList({
  items,
  sort,
  onEnlarge,
}: {
  items: TextileItem[];
  sort: ItemSort;
  onEnlarge: (item: TextileItem) => void;
}) {
  if (items.length === 0) return null;
  return (
    <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl bg-white">
      {groupCopies(items, sort).map((entry) =>
        entry.kind === 'item' ? (
          <ItemRow key={entry.item.id} item={entry.item} onEnlarge={onEnlarge} />
        ) : (
          <GroupRow key={entry.groupId} groupId={entry.groupId} members={entry.members} onEnlarge={onEnlarge} />
        ),
      )}
    </ul>
  );
}

// The photo is a button of its own, outside the link: a button inside a link
// is invalid HTML and unpredictable on iOS. Tapping the photo enlarges it,
// tapping the rest of the row opens the item.
function ItemRow({ item, onEnlarge }: { item: TextileItem; onEnlarge: (item: TextileItem) => void }) {
  const temp = item.maxTempC === null ? nl.form.noMachine : `${item.maxTempC} °C`;
  return (
    <li className="flex items-center">
      {item.photo ? (
        <button
          type="button"
          onClick={() => onEnlarge(item)}
          aria-label={nl.closet.enlargePhoto(item.name)}
          className="shrink-0 py-3 pl-3 active:opacity-70"
        >
          <Thumbnail photo={item.photo} className="size-14" />
        </button>
      ) : (
        <div className="shrink-0 py-3 pl-3">
          <Thumbnail photo={undefined} className="size-14" />
        </div>
      )}
      <Link to={`/items/${item.id}`} className="flex min-w-0 flex-1 items-center self-stretch p-3 active:bg-slate-50">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{item.name}</p>
          <p className="flex items-center gap-1.5 truncate text-sm text-slate-500">
            <ColorSwatch colorGroup={item.colorGroup} />
            {categoryLabels[item.category]} · {temp}
          </p>
          {item.wearCount > 0 && (
            <p className="text-sm text-slate-500">{nl.laundry.wearCountShort(item.wearCount)}</p>
          )}
        </div>
      </Link>
      <button
        type="button"
        onClick={() => void patchLaundry(item.id, item.isDirty ? moveToCloset() : moveToBasket())}
        aria-label={item.isDirty ? nl.closet.toCloset(item.name) : nl.closet.toBasket(item.name)}
        aria-pressed={item.isDirty}
        className={`mr-2 flex size-12 shrink-0 items-center justify-center rounded-full ${
          item.isDirty ? 'bg-sky-100 text-sky-700' : 'text-slate-400 active:bg-slate-100'
        }`}
      >
        <BasketIcon className="size-6" filled={item.isDirty} />
      </button>
    </li>
  );
}
