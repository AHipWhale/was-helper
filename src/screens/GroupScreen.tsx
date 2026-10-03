import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ColorSwatch } from '../components/ColorSwatch';
import { CountStepper } from '../components/CountStepper';
import { PhotoViewer } from '../components/PhotoViewer';
import { ScreenHeader } from '../components/ScreenHeader';
import { Thumbnail } from '../components/Thumbnail';
import { db } from '../db';
import { basketFromGroup, closetFromGroup, groupMembers, wearOneOfGroup } from '../groups';
import { useGoBack } from '../hooks/useGoBack';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { categoryLabels, colorGroupLabels, nl } from '../i18n/nl';
import { pickForBasket, pickForCloset, summarizeGroup } from '../lib/groups';
import type { TextileItem } from '../types';

// Subscreen for a group of identical items: actions that work on one or a
// chosen number of copies, and the separate copies, so one specific sock can
// still be edited or removed.
export function GroupScreen() {
  const { groupId = '' } = useParams();
  // Keyed by group: the live query subscribes once.
  return <GroupLoader key={groupId} groupId={groupId} />;
}

function GroupLoader({ groupId }: { groupId: string }) {
  const goBack = useGoBack();
  const members = useLiveQuery(() => groupMembers(groupId));
  const planned = useLiveQuery(() => db.loads.where('status').equals('planned').toArray());

  if (!members || !planned) return <ScreenHeader title={nl.groups.title} onBack={goBack} />;
  if (members.length < 2) {
    return (
      <>
        <ScreenHeader title={nl.groups.title} onBack={goBack} />
        <div className="mx-auto flex max-w-lg flex-col items-center gap-3 p-6 text-center text-slate-500">
          <p>{members.length === 1 ? nl.groups.single : nl.groups.notFound}</p>
          {members.length === 1 && (
            <Link to={`/items/${members[0].id}`} replace className="min-h-11 font-medium text-sky-700">
              {nl.groups.openSingle}
            </Link>
          )}
        </div>
      </>
    );
  }
  return (
    <Group
      groupId={groupId}
      members={members}
      inPlannedLoad={new Set(planned.flatMap((l) => l.itemIds))}
      onBack={goBack}
    />
  );
}

function Group({
  groupId,
  members,
  inPlannedLoad,
  onBack,
}: {
  groupId: string;
  members: TextileItem[];
  inPlannedLoad: ReadonlySet<string>;
  onBack: () => void;
}) {
  const summary = summarizeGroup(members);
  const sorted = [...members].sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
  const cleanCount = pickForBasket(members, members.length).length;
  const closetable = pickForCloset(members, members.length, inPlannedLoad).length;
  const [toBasket, setToBasket] = useState(1);
  const [toCloset, setToCloset] = useState(1);
  const [message, setMessage] = useState<string>();
  const [enlarged, setEnlarged] = useState(false);
  const closeViewer = useCallback(() => setEnlarged(false), []);
  const name = summary.oldest.name;

  async function wear() {
    const result = await wearOneOfGroup(groupId);
    if (result) setMessage(result.patch.isDirty ? nl.groups.woreToBasket(name) : nl.groups.wore(name));
  }
  async function basket() {
    setMessage(nl.groups.movedToBasket(await basketFromGroup(groupId, Math.min(toBasket, cleanCount))));
    setToBasket(1);
  }
  async function closet() {
    setMessage(nl.groups.movedToCloset(await closetFromGroup(groupId, Math.min(toCloset, closetable))));
    setToCloset(1);
  }

  const primary = 'min-h-12 rounded-xl bg-sky-700 px-4 font-semibold text-white active:bg-sky-800 disabled:bg-slate-300';
  const secondary =
    'min-h-12 rounded-xl border border-sky-700 bg-white px-4 font-semibold text-sky-700 active:bg-sky-50 disabled:border-slate-300 disabled:text-slate-400';

  return (
    <>
      <ScreenHeader title={nl.groups.times(name, summary.count)} onBack={onBack} />
      <main className="mx-auto flex max-w-lg flex-col gap-4 px-4 pt-4 pb-10">
        <div className="flex gap-4">
          {summary.oldest.photo ? (
            <button type="button" onClick={() => setEnlarged(true)} aria-label={nl.closet.enlargePhoto(name)} className="shrink-0 active:opacity-70">
              <Thumbnail photo={summary.oldest.photo} className="size-24" />
            </button>
          ) : (
            <Thumbnail photo={undefined} className="size-24 shrink-0" />
          )}
          <div className="flex min-w-0 flex-col gap-1 text-sm text-slate-600">
            {summary.shared ? (
              <>
                <p className="flex items-center gap-1.5">
                  <ColorSwatch colorGroup={summary.shared.colorGroup} />
                  {colorGroupLabels[summary.shared.colorGroup]}
                </p>
                <p>
                  {categoryLabels[summary.shared.category]} ·{' '}
                  {summary.shared.maxTempC === null ? nl.form.noMachine : `${summary.shared.maxTempC} °C`}
                </p>
              </>
            ) : (
              <p className="font-medium text-amber-800">{nl.groups.mixedSettings}</p>
            )}
            <p>{nl.groups.status(summary.inBasket, summary.worn) || nl.groups.allClean}</p>
          </div>
        </div>

        {message && (
          <p role="status" className="rounded-lg bg-sky-50 p-3 text-sm text-sky-900">
            {message}
          </p>
        )}

        <section className="flex flex-col gap-2 rounded-xl bg-white p-4">
          <button type="button" onClick={() => void wear()} disabled={cleanCount === 0} className={primary}>
            {nl.groups.wear}
          </button>
          <p className="text-sm text-slate-500">{cleanCount === 0 ? nl.groups.noneClean : nl.groups.wearHint}</p>
        </section>

        <section className="flex flex-col gap-3 rounded-xl bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <CountStepper label={nl.groups.toBasket} value={Math.min(toBasket, Math.max(cleanCount, 1))} min={1} max={Math.max(cleanCount, 1)} onChange={setToBasket} />
            <button type="button" onClick={() => void basket()} disabled={cleanCount === 0} className={secondary}>
              {nl.groups.toBasket}
            </button>
          </div>
          <div className="flex items-center justify-between gap-3">
            <CountStepper label={nl.groups.toCloset} value={Math.min(toCloset, Math.max(closetable, 1))} min={1} max={Math.max(closetable, 1)} onChange={setToCloset} />
            <button type="button" onClick={() => void closet()} disabled={closetable === 0} className={secondary}>
              {nl.groups.toCloset}
            </button>
          </div>
          <p className="text-sm text-slate-500">{nl.groups.closetHint}</p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-sm font-semibold text-slate-600">{nl.groups.members}</h2>
          <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl bg-white">
            {sorted.map((m) => (
              <li key={m.id}>
                <Link to={`/items/${m.id}`} className="flex items-center gap-3 p-3 active:bg-slate-50">
                  <Thumbnail photo={m.photo} className="size-10 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{m.name}</span>
                  <span className="shrink-0 text-sm text-slate-500">{nl.groups.memberStatus(m.isDirty, m.wearCount)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      {enlarged && summary.oldest.photo && <PhotoViewer photo={summary.oldest.photo} name={name} onClose={closeViewer} />}
    </>
  );
}
