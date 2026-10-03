import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ColorSwatch } from '../components/ColorSwatch';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ScreenHeader } from '../components/ScreenHeader';
import { Thumbnail } from '../components/Thumbnail';
import { db } from '../db';
import { useGoBack } from '../hooks/useGoBack';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { useNow } from '../hooks/useNow';
import { categoryLabels, colorGroupLabels, fabricClassLabels, nl } from '../i18n/nl';
import { deleteItem, patchLaundry } from '../items';
import { markWashed, markWorn, moveToBasket, moveToCloset, wearsBeforeWash } from '../lib/laundryState';
import { calendarDaysBetween, refreshStatus } from '../lib/refresh';
import type { TextileItem } from '../types';
import { RefreshLabel } from './RefreshScreen';
import { CountStepper } from '../components/CountStepper';
import { createCopies, groupMembers, takeOutOfGroup } from '../groups';
import { formatBytes } from '../i18n/nl';
import { MAX_COPIES_AT_ONCE, copyBytes } from '../lib/groups';

export function ItemDetailScreen() {
  const { id = '' } = useParams();
  // Keyed by id: the live query subscribes once, so going from one item
  // straight to another must mount a fresh screen.
  return <ItemDetailLoader key={id} id={id} />;
}

function ItemDetailLoader({ id }: { id: string }) {
  const goBack = useGoBack();
  // undefined = loading, null = not found
  const item = useLiveQuery(() => db.items.get(id).then((i) => i ?? null));

  if (item === undefined) return <ScreenHeader title="" onBack={goBack} />;
  if (item === null) {
    return (
      <>
        <ScreenHeader title="" onBack={goBack} />
        <p className="p-6 text-center text-slate-500">{nl.closet.notFound}</p>
      </>
    );
  }
  return <ItemDetail item={item} onBack={goBack} />;
}

function ItemDetail({ item, onBack }: { item: TextileItem; onBack: () => void }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Set when "Gedragen" moved the item into the basket by itself, so it does
  // not silently disappear from the closet.
  const [autoBasket, setAutoBasket] = useState(false);
  const threshold = wearsBeforeWash(item);
  const now = useNow();

  async function worn() {
    const patch = markWorn(item);
    await patchLaundry(item.id, patch);
    setAutoBasket(patch.isDirty === true);
  }
  const refresh = refreshStatus(item, now);
  const temp = item.maxTempC === null ? nl.form.noMachine : `${item.maxTempC} °C`;

  async function remove() {
    await deleteItem(item.id);
    onBack();
  }

  return (
    <>
      <ScreenHeader title={item.name} onBack={onBack}>
        <Link
          to={`/items/${item.id}/edit`}
          className="flex min-h-11 items-center rounded-lg px-3 font-medium active:bg-sky-800"
        >
          {nl.detail.edit}
        </Link>
      </ScreenHeader>

      <main className="mx-auto flex max-w-lg flex-col gap-4 px-4 pt-4 pb-56">
        <div className="flex gap-4">
          <Thumbnail photo={item.photo} className="size-28 shrink-0" />
          <div className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
            <p className="flex items-center gap-1.5">
              <ColorSwatch colorGroup={item.colorGroup} />
              {colorGroupLabels[item.colorGroup]}
            </p>
            <p>{categoryLabels[item.category]}{item.brand && ` · ${item.brand}`}</p>
            <p>
              {temp} · {fabricClassLabels[item.fabricClass]}
            </p>
            {item.washSeparately && <p className="font-medium text-amber-700">{nl.form.washSeparately}</p>}
          </div>
        </div>

        <section className="flex flex-col gap-1 rounded-xl bg-white p-4">
          <p className="flex items-center gap-2 font-semibold">
            {item.isDirty ? nl.laundry.inBasket : nl.laundry.inCloset}
          </p>
          <p className="text-slate-600">{nl.laundry.wearCount(item.wearCount)}</p>
          {threshold !== undefined && <p className="text-sm text-slate-500">{nl.laundry.autoBasketRule(threshold)}</p>}
          {refresh ? (
            <RefreshLabel status={refresh} />
          ) : (
            <p className="text-slate-600">
              {item.lastWashedAt === undefined
                ? nl.laundry.neverWashed
                : nl.laundry.lastWashed(Math.max(0, calendarDaysBetween(item.lastWashedAt, now)))}
            </p>
          )}
        </section>

        <GroupSection item={item} />

        {(item.material || item.notes) && (
          <section className="flex flex-col gap-1 rounded-xl bg-white p-4 text-sm text-slate-600">
            {item.material && <p>{item.material}</p>}
            {item.notes && <p className="whitespace-pre-line">{item.notes}</p>}
          </section>
        )}

        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="min-h-12 rounded-xl border border-red-200 bg-white font-semibold text-red-700 active:bg-red-50"
        >
          {nl.form.delete}
        </button>
      </main>

      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] backdrop-blur">
        {autoBasket && item.isDirty && (
          <p role="status" className="mx-auto mb-3 max-w-lg rounded-lg bg-sky-50 p-3 text-sm text-sky-900">
            {nl.laundry.autoBasketDone(item.wearCount)}
          </p>
        )}
        <div className="mx-auto grid max-w-lg grid-cols-2 gap-2">
          {item.isDirty ? (
            <ActionButton onClick={() => patchLaundry(item.id, moveToCloset())}>{nl.laundry.toCloset}</ActionButton>
          ) : (
            <ActionButton onClick={worn}>{nl.laundry.worn}</ActionButton>
          )}
          {item.isDirty ? (
            <ActionButton primary onClick={() => patchLaundry(item.id, markWashed(Date.now()))}>
              {refresh ? nl.laundry.refreshed : nl.laundry.washed}
            </ActionButton>
          ) : (
            <ActionButton primary onClick={() => patchLaundry(item.id, moveToBasket())}>
              {nl.laundry.toBasket}
            </ActionButton>
          )}
          {refresh && !item.isDirty && (
            <ActionButton className="col-span-2" onClick={() => patchLaundry(item.id, markWashed(Date.now()))}>
              {nl.laundry.refreshed}
            </ActionButton>
          )}
        </div>
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title={nl.form.deleteConfirm(item.name)}
          body={nl.form.deleteConfirmBody}
          confirmLabel={nl.form.delete}
          onConfirm={() => void remove()}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}

function ActionButton({
  primary = false,
  className = '',
  onClick,
  children,
}: {
  primary?: boolean;
  className?: string;
  onClick: () => Promise<void>;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={() => void onClick()}
      className={`min-h-12 rounded-xl font-semibold ${
        primary
          ? 'bg-sky-700 text-white active:bg-sky-800'
          : 'bg-slate-100 text-slate-800 active:bg-slate-200'
      } ${className}`}
    >
      {children}
    </button>
  );
}

// From this many copies at once the size of the photos is shown as a warning.
const LARGE_COPY_COUNT = 10;

// Group membership and "Kopie maken". Every copy is its own item with the same
// groupId; the closet shows them as one card (src/lib/groups.ts).
function GroupSection({ item }: { item: TextileItem }) {
  // Reads the item fresh, so the count follows when a copy gives it a group.
  const groupSize = useLiveQuery(async () => {
    const fresh = await db.items.get(item.id);
    return fresh?.groupId ? (await groupMembers(fresh.groupId)).length : 0;
  });
  const [count, setCount] = useState(1);
  const [message, setMessage] = useState<string>();
  const [groupId, setGroupId] = useState(item.groupId);
  const size = formatBytes(copyBytes(item) * count);

  async function copy() {
    const id = await createCopies(item.id, count);
    setGroupId(id);
    setMessage(nl.groups.copied(count));
    setCount(1);
  }

  async function takeOut() {
    await takeOutOfGroup(item.id);
    setGroupId(undefined);
    setMessage(nl.groups.takenOut);
  }

  const inGroup = item.groupId !== undefined && (groupSize ?? 0) > 1;
  return (
    <section className="flex flex-col gap-3 rounded-xl bg-white p-4">
      {inGroup && (
        <div className="flex flex-col gap-2">
          <p className="text-slate-700">{nl.groups.partOfGroup(groupSize ?? 0)}</p>
          <div className="flex flex-wrap gap-2">
            <Link
              to={`/groups/${item.groupId}`}
              className="flex min-h-11 items-center rounded-lg border border-sky-700 px-3 text-sm font-semibold text-sky-700 active:bg-sky-50"
            >
              {nl.groups.toGroup}
            </Link>
            <button
              type="button"
              onClick={() => void takeOut()}
              className="min-h-11 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 active:bg-slate-50"
            >
              {nl.groups.takeOut}
            </button>
          </div>
          <p className="text-sm text-slate-500">{nl.groups.takeOutHint}</p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <p className="font-semibold">{nl.groups.copyTitle}</p>
        <p className="text-sm text-slate-500">{nl.groups.copyHint}</p>
        <div className="flex items-center justify-between gap-3">
          <CountStepper label={nl.groups.copyCount} value={count} min={1} max={MAX_COPIES_AT_ONCE} onChange={setCount} />
          <button
            type="button"
            onClick={() => void copy()}
            className="min-h-11 rounded-lg bg-sky-700 px-4 text-sm font-semibold text-white active:bg-sky-800"
          >
            {nl.groups.copyButton(count)}
          </button>
        </div>
        {copyBytes(item) > 0 &&
          (count >= LARGE_COPY_COUNT ? (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              {nl.groups.copyLarge(count, size)}
            </p>
          ) : (
            <p className="text-sm text-slate-500">{nl.groups.copySize(size)}</p>
          ))}
      </div>

      {message && (
        <div role="status" className="flex flex-wrap items-center gap-2 rounded-lg bg-sky-50 p-3 text-sm text-sky-900">
          <span>{message}</span>
          {groupId && message !== nl.groups.takenOut && (
            <Link to={`/groups/${groupId}`} className="font-semibold text-sky-700 underline">
              {nl.groups.toGroup}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
