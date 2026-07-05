import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Crown Hub render error:', error, info?.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ maxWidth: 500, margin: '80px auto', padding: 32 }} className="ch-card">
          <h2 style={{ color: 'var(--ch-gold)', marginTop: 0 }}>Something went wrong</h2>
          <pre style={{ padding: 16, background: 'rgba(0,0,0,0.2)', borderRadius: 12, overflow: 'auto', fontSize: 13, color: 'rgba(255,255,255,0.95)' }}>
            {this.state.error?.message || String(this.state.error)}
          </pre>
          <p style={{ color: 'rgba(255,255,255,0.9)' }}>Refresh the page to try again. If the problem continues, copy the error above and share it.</p>
          <button onClick={() => window.location.reload()} className="ch-btn-dark">
            Refresh page
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
