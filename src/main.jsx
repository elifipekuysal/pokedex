import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import { CompareProvider } from './CompareContext.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <CompareProvider>
        <App />
      </CompareProvider>
    </HashRouter>
  </StrictMode>,
)
