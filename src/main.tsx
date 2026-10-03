import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { clearDisallowedRefreshIntervals, migratePhotoBlobsToBytes } from './migrations.ts'
import { seedProgramsOnce } from './programs.ts'

function render() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <HashRouter>
        <App />
      </HashRouter>
    </StrictMode>,
  )
}

// A failed startup step must not keep the app from starting; each is retried
// on the next launch.
Promise.all([
  migratePhotoBlobsToBytes().catch((error: unknown) => console.error('Photo migration failed', error)),
  clearDisallowedRefreshIntervals().catch((error: unknown) => console.error('Refresh migration failed', error)),
  seedProgramsOnce().catch((error: unknown) => console.error('Seeding programs failed', error)),
]).finally(render)
