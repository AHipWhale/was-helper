import { Link } from 'react-router';
import { ApiKeySection } from '../components/ApiKeySection';
import { BackupSection } from '../components/BackupSection';
import { ChevronRightIcon } from '../components/icons';
import { StorageSection } from '../components/StorageSection';
import { ScreenHeader } from '../components/ScreenHeader';
import { nl } from '../i18n/nl';

export function SettingsScreen() {
  return (
    <>
      <ScreenHeader title={nl.settings.title} />
      <main className="mx-auto flex max-w-lg flex-col gap-10 px-4 pt-4 pb-28">
        <Link to="/settings/machine" className="flex items-center gap-3 rounded-xl bg-white p-4 active:bg-slate-50">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-lg font-semibold">{nl.settings.machineTitle}</span>
            <span className="text-sm text-slate-500">{nl.settings.machineRow}</span>
          </span>
          <ChevronRightIcon className="size-5 shrink-0 text-slate-400" />
        </Link>

        <ApiKeySection />

        <BackupSection />

        <StorageSection />
      </main>
    </>
  );
}
