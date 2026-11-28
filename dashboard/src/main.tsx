import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

try {
  const stored = localStorage.getItem('ui-store')
  if (stored) {
    const parsed = JSON.parse(stored)
    if (parsed?.state?.theme === 'light') {
      document.documentElement.classList.add('light')
    }
  }
} catch {
  // Ignore invalid localStorage state
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
