import { Link, useSearchParams } from 'react-router';
import { ChoiceChips } from '../components/ChoiceChips';
import { ColorSwatch } from '../components/ColorSwatch';
import { BackupReminder, InstallNotice } from '../components/Notices';
import { ScreenHeader } from '../components/ScreenHeader';
import { Thumbnail } from '../components/Thumbnail';
import { db } from '../db';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { categoryLabels, colorGroupLabels, nl } from '../i18n/nl';
import { EMPTY_FILTER, filterItems, type ItemFilter } from '../lib/itemFilter';
import { moveToBasket, moveToCloset } from '../lib/laundryState';
import { patchLaundry } from '../items';
import { BasketIcon } from '../components/icons';
import { CATEGORIES, COLOR_GROUPS, type Category, type ColorGroup, type TextileItem } from '../types';

// Filters live in the URL so they survive opening an item and going back.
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
  };
  const update = (patch: Partial<ItemFilter>) => {
    const next = { ...filter, ...patch };
    const search = new URLSearchParams();
    if (next.query) search.set('q', next.query);
    if (next.colorGroup) search.set('color', next.colorGroup);
    if (next.category) search.set('category', next.category);
    if (next.dirty !== null) search.set('state', next.dirty ? 'dirty' : 'clean');
    setParams(search, { replace: true });
  };
  return [filter, update];
}

export function ClosetScreen() {
  const items = useLiveQuery(() => db.items.toArray());
  const [filter, setFilter] = useFilter();
  const visible = items ? filterItems(items, filter) : [];
  const hasFilter =
    filter.query !== '' || filter.colorGroup !== null || filter.category !== null || filter.dirty !== null;

  return (
    <>
      <ScreenHeader title={nl.closet.title}>
        {items && <span className="text-sm text-sky-100">{nl.closet.count(items.length)}</span>}
      </ScreenHeader>

      <main className="mx-auto max-w-lg px-4 pt-3 pb-44">
        <div className="flex flex-col gap-3 not-empty:mb-3">
          <InstallNotice />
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
                onClick={() => setFilter(EMPTY_FILTER)}
                className="min-h-11 font-medium text-sky-700"
              >
                {nl.closet.clearFilters}
              </button>
            )}
          </div>
        )}

        <ul className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-xl bg-white">
          {visible.map((item) => (
            <ItemRow key={item.id} item={item} />
          ))}
        </ul>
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
    </>
  );
}

function ItemRow({ item }: { item: TextileItem }) {
  const temp = item.maxTempC === null ? nl.form.noMachine : `${item.maxTempC} °C`;
  return (
    <li className="flex items-center">
      <Link to={`/items/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-3 active:bg-slate-50">
        <Thumbnail photo={item.photo} className="size-14 shrink-0" />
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
