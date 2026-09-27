import { Link } from 'react-router';
import { ColorSwatch } from '../components/ColorSwatch';
import { ScreenHeader } from '../components/ScreenHeader';
import { Thumbnail } from '../components/Thumbnail';
import { BasketIcon } from '../components/icons';
import { db } from '../db';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { colorGroupLabels, fabricClassLabels, joinNames, nl } from '../i18n/nl';
import { analyzeLoad, type LoadAnalysis, type LoadWarning } from '../lib/planner';
import { completeLoad, replanAll, returnToBasket, splitOff } from '../loads';
import { COLOR_GROUPS, type TextileItem, type WashLoad } from '../types';

export function LoadsScreen() {
  const loads = useLiveQuery(() => db.loads.where('status').equals('planned').toArray());
  const items = useLiveQuery(() => db.items.toArray());
  const programs = useLiveQuery(() => db.programs.toArray());

  if (!loads || !items || !programs) return <ScreenHeader title={nl.loads.title} />;

  const byId = new Map(items.map((i) => [i.id, i]));
  const cards = loads
    .map((load) => {
      const loadItems = load.itemIds.flatMap((id) => byId.get(id) ?? []);
      return { load, loadItems, analysis: loadItems.length ? analyzeLoad(load, loadItems, programs) : null };
    })
    .filter((c): c is { load: WashLoad; loadItems: TextileItem[]; analysis: LoadAnalysis } => c.analysis !== null)
    .sort(
      (a, b) =>
        COLOR_GROUPS.indexOf(a.load.colorGroup) - COLOR_GROUPS.indexOf(b.load.colorGroup) ||
        Number(a.load.handwash) - Number(b.load.handwash) ||
        b.loadItems.length - a.loadItems.length ||
        a.load.createdAt - b.load.createdAt,
    );

  return (
    <>
      <ScreenHeader title={nl.loads.title}>
        {cards.length > 0 && <span className="text-sm text-sky-100">{nl.loads.count(cards.length)}</span>}
      </ScreenHeader>
      <main className="mx-auto flex max-w-lg flex-col gap-4 px-4 pt-3 pb-28">
        {cards.length === 0 && (
          <div className="flex flex-col items-center gap-3 pt-20 text-center">
            <p className="text-lg font-medium">{nl.loads.emptyTitle}</p>
            <Link to="/basket" replace className="min-h-11 font-medium text-sky-700">
              {nl.loads.emptyBody}
            </Link>
          </div>
        )}

        {cards.map(({ load, loadItems, analysis }) => (
          <LoadCard key={load.id} load={load} items={loadItems} analysis={analysis} />
        ))}

        {cards.length > 0 && (
          <div className="flex flex-col gap-1 pt-2">
            <button
              type="button"
              onClick={() => void replanAll()}
              className="min-h-12 rounded-xl border border-slate-300 bg-white font-semibold text-slate-700 active:bg-slate-50"
            >
              {nl.loads.replan}
            </button>
            <p className="text-center text-sm text-slate-500">{nl.loads.replanHint}</p>
          </div>
        )}
      </main>
    </>
  );
}

function LoadCard({ load, items, analysis }: { load: WashLoad; items: TextileItem[]; analysis: LoadAnalysis }) {
  const { advice } = analysis;
  const separately = items.length === 1 && items[0].washSeparately;
  const names = (ids: string[]) =>
    joinNames(ids.map((id) => items.find((i) => i.id === id)?.name ?? ''));

  function complete() {
    const used =
      advice.kind === 'machine'
        ? { tempC: advice.choice.tempC, programId: advice.choice.program.id }
        : { tempC: advice.maxTempC ?? undefined };
    void completeLoad(load.id, used);
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl bg-white p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
        <ColorSwatch colorGroup={load.colorGroup} />
        {colorGroupLabels[load.colorGroup]}
        {load.handwash && <Badge>{nl.loads.handwash}</Badge>}
        {separately && <Badge>{nl.loads.separately}</Badge>}
        <span className="ml-auto">{nl.closet.count(items.length)}</span>
      </div>

      {advice.kind === 'machine' ? (
        <div>
          <p className="text-2xl font-semibold">{nl.loads.machineAdvice(advice.choice.program.name, advice.choice.tempC)}</p>
          {advice.alternatives.length > 0 && (
            <p className="text-sm text-slate-500">
              {nl.loads.alternatives}{' '}
              {advice.alternatives
                .slice(0, 3)
                .map((a) => nl.loads.machineAdvice(a.program.name, a.tempC))
                .join(' · ')}
            </p>
          )}
        </div>
      ) : (
        <div>
          <p className="text-2xl font-semibold">{nl.loads.handwashAdvice(advice.maxTempC)}</p>
          <p className="text-sm text-slate-500">
            {advice.reason === 'label' ? nl.loads.handwashReason : nl.loads.noProgram}
          </p>
        </div>
      )}

      {analysis.warnings.map((warning) => (
        <Warning key={warning.kind} warning={warning} names={names} onSplit={(ids) => void splitOff(load.id, ids)} />
      ))}

      <ul className="divide-y divide-slate-100">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-2">
            <Link to={`/items/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Thumbnail photo={item.photo} className="size-10 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{item.name}</span>
                <span className="block truncate text-sm text-slate-500">
                  {item.maxTempC === null ? nl.form.noMachine : `max. ${item.maxTempC} °C`} ·{' '}
                  {fabricClassLabels[item.fabricClass]}
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => void returnToBasket(load.id, item.id)}
              aria-label={nl.loads.returnItem(item.name)}
              title={nl.loads.toBasket}
              className="flex size-11 shrink-0 items-center justify-center rounded-full text-sky-700 active:bg-sky-50"
            >
              <BasketIcon className="size-6" />
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={complete}
        className="min-h-12 rounded-xl bg-sky-700 font-semibold text-white active:bg-sky-800"
      >
        {nl.loads.washed}
      </button>
    </section>
  );
}

function Warning({
  warning,
  names,
  onSplit,
}: {
  warning: LoadWarning;
  names: (ids: string[]) => string;
  onSplit: (itemIds: string[]) => void;
}) {
  if (warning.kind === 'small') {
    return <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">{nl.loads.smallWarning(warning.itemCount)}</p>;
  }
  const text =
    warning.kind === 'fabric'
      ? nl.loads.fabricWarning(
          names(warning.itemIds),
          warning.itemIds.length,
          fabricClassLabels[warning.loadClass],
          fabricClassLabels[warning.restClass],
        )
      : nl.loads.temperatureWarning(names(warning.itemIds), warning.itemIds.length, warning.restTempC, warning.loadTempC);
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3">
      <p className="text-sm text-amber-900">{text}</p>
      <button
        type="button"
        onClick={() => onSplit(warning.itemIds)}
        className="min-h-11 self-start rounded-lg bg-amber-600 px-4 text-sm font-semibold text-white active:bg-amber-700"
      >
        {nl.loads.split}
      </button>
    </div>
  );
}

function Badge({ children }: { children: string }) {
  return <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">{children}</span>;
}
