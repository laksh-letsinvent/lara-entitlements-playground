import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex items-center justify-center h-full text-center p-6">
          <div>
            <div className="text-text-muted text-sm mb-2">Panel unavailable</div>
            <div className="text-text-muted text-xs font-mono mb-3 max-w-xs">{this.state.error.message}</div>
            <button
              onClick={() => this.setState({ error: null })}
              className="btn btn-ghost text-xs"
            >
              Retry
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
