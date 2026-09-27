import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router';
import { db } from '../db';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { useNow } from '../hooks/useNow';
import { nl } from '../i18n/nl';
import { isRefreshDue, refreshStatus } from '../lib/refresh';
import { BasketIcon, BedIcon, ClosetIcon, MachineIcon, SettingsIcon } from './icons';

// Layout for the top-level screens: the screen itself plus a bottom tab bar.
export function TabLayout() {
  const items = useLiveQuery(() => db.items.toArray());
  const planned = useLiveQuery(() => db.loads.where('status').equals('planned').toArray());
  const now = useNow();
  // Basket: dirty items that are not in a planned load yet.
  const inLoad = new Set((planned ?? []).flatMap((l) => l.itemIds));
  const basketCount = items?.filter((i) => i.isDirty && !inLoad.has(i.id)).length ?? 0;
  const loadCount = planned?.length ?? 0;
  const refreshCount = items?.filter((i) => isRefreshDue(refreshStatus(i, now))).length ?? 0;

  return (
    <>
      <Outlet />
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          <Tab to="/" label={nl.tabs.closet} icon={<ClosetIcon className="size-6" />} />
          <Tab to="/basket" label={nl.tabs.basket} icon={<BasketIcon className="size-6" />} badge={basketCount} />
          <Tab to="/loads" label={nl.tabs.loads} icon={<MachineIcon className="size-6" />} badge={loadCount} />
          <Tab
            to="/refresh"
            label={nl.tabs.refresh}
            icon={<BedIcon className="size-6" />}
            badge={refreshCount}
            badgeUrgent
          />
          <Tab to="/settings" label={nl.tabs.settings} icon={<SettingsIcon className="size-6" />} />
        </div>
      </nav>
    </>
  );
}

function Tab({
  to,
  label,
  icon,
  badge = 0,
  badgeUrgent = false,
}: {
  to: string;
  label: string;
  icon: ReactNode;
  badge?: number;
  badgeUrgent?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end
      replace
      className={({ isActive }) =>
        `flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-medium ${
          isActive ? 'text-sky-700' : 'text-slate-500'
        }`
      }
    >
      <span className="relative">
        {icon}
        {badge > 0 && (
          <span
            className={`absolute -top-1.5 -right-3 min-w-5 rounded-full px-1 text-center text-[11px] leading-5 font-semibold text-white ${
              badgeUrgent ? 'bg-amber-600' : 'bg-sky-700'
            }`}
          >
            {badge}
          </span>
        )}
      </span>
      {label}
    </NavLink>
  );
}
