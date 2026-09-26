import { nl } from './i18n/nl';

function App() {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900">
      <header className="bg-sky-700 px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-3 text-white">
        <h1 className="text-xl font-semibold">{nl.appName}</h1>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-2 px-6 pb-[env(safe-area-inset-bottom)] text-center">
        <p className="text-lg font-medium">{nl.home.emptyTitle}</p>
        <p className="text-slate-500">{nl.home.emptyBody}</p>
      </main>
    </div>
  );
}

export default App;
