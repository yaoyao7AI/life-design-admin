import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import { AuthProvider } from './auth/AuthContext'
import { clearEventsToken } from './events-auth/eventsTokenStore'
import './styles/tokens.css'
import './components/ui/ui.css'

window.addEventListener('lda:unauthorized', () => {
  clearEventsToken()
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>,
)
