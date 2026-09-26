import { Link } from 'react-router';
import { ColorSwatch } from '../components/ColorSwatch';
import { ScreenHeader } from '../components/ScreenHeader';
import { Thumbnail } from '../components/Thumbnail';
import { db } from '../db';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { categoryLabels, nl } from '../i18n/nl';
import { patchLaundry } from '../items';
import { markWashed } from '../lib/laundryState';
import { COLOR_GROUPS, type TextileItem } from '../types';

export function BasketScreen() {
  const items = useLiveQuery(() => db.items.toArray());
  // Sorted by color group so items that go together are next to each other.
  const dirty = (items ?? [])
    .filter((i) => i.isDirty)
    .sort(
      (a, b) =>
        COLOR_GROUPS.indexOf(a.colorGroup) - COLOR_GROUPS.indexOf(b.colorGroup) ||
        a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' }),
    );

  return (
    <>
      <ScreenHeader title={nl.basket.title}>
        {items && dirty.length > 0 && (
          <span className="text-sm text-sky-100">{nl.closet.count(dirty.length)}</span>
        )}
      </ScreenHeader>
      <main className="mx-auto max-w-lg px-4 pt-3 pb-28">
        {items && dirty.length === 0 && (
          <div className="flex flex-col items-center gap-2 pt-24 text-center">
            <p className="text-lg font-medium">{nl.basket.emptyTitle}</p>
            <p className="text-slate-500">{nl.basket.emptyBody}</p>
          </div>
        )}
        {dirty.length > 0 && (
          <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl bg-white">
            {dirty.map((item) => (
              <BasketRow key={item.id} item={item} />
            ))}
          </ul>
        )}
      </main>
    </>
  );
}

function BasketRow({ item }: { item: TextileItem }) {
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
        </div>
      </Link>
      <button
        type="button"
        onClick={() => void patchLaundry(item.id, markWashed(Date.now()))}
        className="mr-3 min-h-11 shrink-0 rounded-lg bg-sky-700 px-3 text-sm font-semibold text-white active:bg-sky-800"
      >
        {nl.laundry.washed}
      </button>
    </li>
  );
}
