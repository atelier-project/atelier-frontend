import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import '@/assets/index.css'
import '@/assets/layout.css'
import '@/assets/market.css'
import '@/assets/preferences.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Atelier root element is missing')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
