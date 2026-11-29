import { Component, ReactNode } from 'react'
import { logError } from '../services/errorLog'

// If a screen crashes, show a friendly message with a reload button instead of
// a blank page, and record the error for the administrator.

export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() { return { failed: true } }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    logError(error.message, `${error.stack || ''}\n${info.componentStack || ''}`)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#141414', color: '#fff', fontFamily: 'Inter, system-ui, sans-serif', padding: 24, textAlign: 'center' }}>
        <div style={{ maxWidth: 360 }}>
          <div style={{ fontSize: 44 }}>😿</div>
          <h1 style={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontSize: 22, margin: '12px 0 6px' }}>Algo correu mal</h1>
          <p style={{ color: '#a1a1aa', fontSize: 14.5, lineHeight: 1.5, margin: 0 }}>O Mivvi teve um problema neste ecrã. Já avisámos a equipa. Experimenta recarregar.</p>
          <button onClick={() => location.assign('/dashboard')} style={{ marginTop: 20, height: 44, padding: '0 22px', border: 0, borderRadius: 999, background: '#fff', color: '#0d0d0d', font: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer' }}>Recarregar</button>
        </div>
      </div>
    )
  }
}
