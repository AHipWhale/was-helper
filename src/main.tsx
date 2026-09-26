import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { migratePhotoBlobsToBytes } from './migrations.ts'

function render() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <HashRouter>
        <App />
      </HashRouter>
    </StrictMode>,
  )
}

// A failed migration must not keep the app from starting; it is retried on the
// next launch.
migratePhotoBlobsToBytes()
  .catch((error: unknown) => console.error('Photo migration failed', error))
  .finally(render)
