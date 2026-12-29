import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { registerServiceWorker } from './utils/pwaUpdate'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)

// Keep the first render independent of remote font availability.
const fonts = document.querySelector<HTMLLinkElement>('#museum-fonts')
if (fonts) fonts.media = 'all'

registerServiceWorker()
