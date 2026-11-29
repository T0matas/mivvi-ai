import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import '@fontsource/roboto/300.css'
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import './index.css'
import { soundManager } from './utils/soundEffects'
import ErrorBoundary from './components/ErrorBoundary'
import { startErrorLog } from './services/errorLog'
import { startReminderSync } from './services/reminders'

// Inicializar sistema de sons
soundManager.init()
// Errors on students' devices go to the admin panel.
startErrorLog()
// The review dates the daily reminders use.
startReminderSync()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)

