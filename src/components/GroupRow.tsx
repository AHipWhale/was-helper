import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { categoryLabels, nl } from '../i18n/nl';
import { summarizeGroup } from '../lib/groups';
import type { TextileItem } from '../types';
import { ColorSwatch } from './ColorSwatch';
import { Thumbnail } from './Thumbnail';

interface Props {
  groupId: string;
  members: TextileItem[];
  onEnlarge: (item: TextileItem) => void;
  // Optional action on the right, e.g. "Gewassen" in the basket.
  action?: ReactNode;
}

// One card for a group of identical items: "Witte sokken ×8". Like ItemRow,
// the photo is its own button next to the link (a button inside a link is
// invalid HTML). The photo and name are those of the oldest member.
export function GroupRow({ groupId, members, onEnlarge, action }: Props) {
  const summary = summarizeGroup(members);
  const { oldest, shared } = summary;
  const status = nl.groups.status(summary.inBasket, summary.worn);
  return (
    <li className="flex items-center">
      {oldest.photo ? (
        <button
          type="button"
          onClick={() => onEnlarge(oldest)}
          aria-label={nl.closet.enlargePhoto(oldest.name)}
          className="shrink-0 py-3 pl-3 active:opacity-70"
        >
          <Thumbnail photo={oldest.photo} className="size-14" />
        </button>
      ) : (
        <div className="shrink-0 py-3 pl-3">
          <Thumbnail photo={undefined} className="size-14" />
        </div>
      )}
      <Link
        to={`/groups/${groupId}`}
        aria-label={nl.groups.open(nl.groups.times(oldest.name, summary.count))}
        className="flex min-w-0 flex-1 items-center self-stretch p-3 active:bg-slate-50"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{nl.groups.times(oldest.name, summary.count)}</p>
          {shared ? (
            <p className="flex items-center gap-1.5 truncate text-sm text-slate-500">
              <ColorSwatch colorGroup={shared.colorGroup} />
              {categoryLabels[shared.category]} · {shared.maxTempC === null ? nl.form.noMachine : `${shared.maxTempC} °C`}
            </p>
          ) : (
            <p className="truncate text-sm text-amber-800">{nl.groups.mixedSettings}</p>
          )}
          {status && <p className="truncate text-sm text-slate-500">{status}</p>}
        </div>
      </Link>
      {action}
    </li>
  );
}
