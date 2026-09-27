import { useState } from 'react';
import { Link } from 'react-router';
import { ApiKeySection } from '../components/ApiKeySection';
import { BackupSection } from '../components/BackupSection';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StorageSection } from '../components/StorageSection';
import { ScreenHeader } from '../components/ScreenHeader';
import { db } from '../db';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { fabricClassLabels, nl } from '../i18n/nl';
import { sortPrograms } from '../lib/programs';
import { isProgramListChecked, markProgramListChecked, resetProgramsToStartList } from '../programs';
import type { WashProgram } from '../types';

export function SettingsScreen() {
  const programs = useLiveQuery(() => db.programs.toArray());
  const checked = useLiveQuery(() => isProgramListChecked());
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <>
      <ScreenHeader title={nl.settings.title} />
      <main className="mx-auto flex max-w-lg flex-col gap-10 px-4 pt-4 pb-28">
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-lg font-semibold">{nl.settings.machineTitle}</h2>
            <p className="text-sm text-slate-500">{nl.settings.machineBody}</p>
          </div>

          {checked === false && programs && programs.length > 0 && (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
              <p className="font-medium text-amber-900">{nl.settings.checkNotice}</p>
              <p className="text-sm text-amber-800">{nl.settings.checkNoticeDetail}</p>
              <button
                type="button"
                onClick={() => void markProgramListChecked()}
                className="min-h-11 rounded-lg bg-amber-600 font-semibold text-white active:bg-amber-700"
              >
                {nl.settings.markChecked}
              </button>
            </div>
          )}

          {programs && programs.length === 0 && <p className="text-slate-500">{nl.settings.noPrograms}</p>}

          {programs && programs.length > 0 && (
            <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl bg-white">
              {sortPrograms(programs).map((program) => (
                <ProgramRow key={program.id} program={program} />
              ))}
            </ul>
          )}

          <Link
            to="/settings/programs/new"
            className="flex min-h-12 items-center justify-center rounded-xl border border-sky-700 bg-white font-semibold text-sky-700 active:bg-sky-50"
          >
            {nl.settings.addProgram}
          </Link>

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="min-h-12 rounded-xl border border-red-200 bg-white font-semibold text-red-700 active:bg-red-50"
          >
            {nl.settings.resetPrograms}
          </button>
        </section>

        <ApiKeySection />

        <BackupSection />

        <StorageSection />
      </main>

      {confirmReset && (
        <ConfirmDialog
          title={nl.settings.resetConfirm}
          body={nl.settings.resetConfirmBody}
          confirmLabel={nl.settings.resetConfirmButton}
          onConfirm={() => {
            setConfirmReset(false);
            void resetProgramsToStartList();
          }}
          onCancel={() => setConfirmReset(false)}
        />
      )}
    </>
  );
}

function ProgramRow({ program }: { program: WashProgram }) {
  const extras = [
    program.maxSpinRpm && `${program.maxSpinRpm} ${nl.program.spinUnit}`,
    program.durationMin && `${program.durationMin} ${nl.program.durationUnit}`,
  ].filter(Boolean);
  return (
    <li>
      <Link to={`/settings/programs/${program.id}`} className="flex flex-col gap-0.5 p-3 active:bg-slate-50">
        <span className="font-medium">{program.name}</span>
        <span className="text-sm text-slate-600">
          {fabricClassLabels[program.fabricClass]} · {nl.program.tempList(program.tempOptions)}
          {extras.length > 0 && ` · ${extras.join(' · ')}`}
        </span>
        {program.note && <span className="text-sm text-slate-500">{program.note}</span>}
      </Link>
    </li>
  );
}
