import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { GroupRow } from '../components/GroupRow';
import { PhotoViewer } from '../components/PhotoViewer';
import { washItems } from '../groups';
import { groupCopies } from '../lib/groups';
import { ColorSwatch } from '../components/ColorSwatch';
import { ScreenHeader } from '../components/ScreenHeader';
import { Thumbnail } from '../components/Thumbnail';
import { db } from '../db';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { categoryLabels, nl } from '../i18n/nl';
import { patchLaundry } from '../items';
import { markWashed } from '../lib/laundryState';
import { planBasket } from '../loads';
import { COLOR_GROUPS, type TextileItem } from '../types';

export function BasketScreen() {
  const navigate = useNavigate();
  const items = useLiveQuery(() => db.items.toArray());
  const planned = useLiveQuery(() => db.loads.where('status').equals('planned').toArray());
  const inLoad = new Set((planned ?? []).flatMap((l) => l.itemIds));
  const allDirty = (items ?? []).filter((i) => i.isDirty);
  // The basket holds dirty items that are not in a planned load yet. Sorted by
  // color group so items that go together are next to each other.
  const basket = allDirty
    .filter((i) => !inLoad.has(i.id))
    .sort(
      (a, b) =>
        COLOR_GROUPS.indexOf(a.colorGroup) - COLOR_GROUPS.indexOf(b.colorGroup) ||
        a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' }),
    );
  const loaded = items !== undefined && planned !== undefined;
  const [enlarged, setEnlarged] = useState<TextileItem>();
  const closeViewer = useCallback(() => setEnlarged(undefined), []);

  async function plan() {
    await planBasket();
    navigate('/loads', { replace: true });
  }

  return (
    <>
      <ScreenHeader title={nl.basket.title}>
        {loaded && basket.length > 0 && <span className="text-sm text-sky-100">{nl.closet.count(basket.length)}</span>}
      </ScreenHeader>
      <main className="mx-auto flex max-w-lg flex-col gap-3 px-4 pt-3 pb-28">
        {planned && planned.length > 0 && (
          <Link
            to="/loads"
            replace
            className="flex min-h-12 items-center justify-between rounded-xl bg-sky-50 px-4 font-medium text-sky-800 active:bg-sky-100"
          >
            {nl.basket.plannedBanner(planned.length)}
            <span className="font-semibold">{nl.basket.viewLoads} ›</span>
          </Link>
        )}

        {loaded && basket.length === 0 && (
          <div className="flex flex-col items-center gap-2 pt-20 text-center">
            <p className="text-lg font-medium">{allDirty.length ? nl.basket.allPlanned : nl.basket.emptyTitle}</p>
            {allDirty.length === 0 && <p className="text-slate-500">{nl.basket.emptyBody}</p>}
          </div>
        )}

        {basket.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => void plan()}
              className="min-h-12 rounded-xl bg-sky-700 font-semibold text-white active:bg-sky-800"
            >
              {nl.basket.plan}
            </button>
            <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl bg-white">
              {groupCopies(basket, 'name').map((entry) =>
                entry.kind === 'item' ? (
                  <BasketRow key={entry.item.id} item={entry.item} />
                ) : (
                  <GroupRow
                    key={entry.groupId}
                    groupId={entry.groupId}
                    members={entry.members}
                    onEnlarge={setEnlarged}
                    action={
                      // The copies on this card, washed outside the planner.
                      <button
                        type="button"
                        onClick={() => void washItems(entry.members.map((m) => m.id))}
                        className="mr-3 min-h-11 shrink-0 rounded-lg bg-slate-100 px-3 text-sm font-semibold text-slate-800 active:bg-slate-200"
                      >
                        {nl.groups.washedAll(entry.members.length)}
                      </button>
                    }
                  />
                ),
              )}
            </ul>
          </>
        )}
      </main>
      {enlarged?.photo && <PhotoViewer photo={enlarged.photo} name={enlarged.name} onClose={closeViewer} />}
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
      {/* For items washed outside the planner. */}
      <button
        type="button"
        onClick={() => void patchLaundry(item.id, markWashed(Date.now()))}
        className="mr-3 min-h-11 shrink-0 rounded-lg bg-slate-100 px-3 text-sm font-semibold text-slate-800 active:bg-slate-200"
      >
        {nl.laundry.washed}
      </button>
    </li>
  );
}
