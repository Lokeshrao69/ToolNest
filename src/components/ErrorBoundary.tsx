import { Component, type ErrorInfo, type ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'

interface State {
  error: Error | null
}

/** Catches rendering errors in a tool so one broken tool can't take down the page. */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, State> {
  override state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  override componentDidUpdate(prev: { resetKey?: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    // Logged locally only — never sent anywhere, and never includes file contents.
    console.error('Tool crashed:', error.message, info.componentStack)
  }

  override render() {
    const { error } = this.state
    if (!error) return this.props.children
    const chunkFailed = /dynamically imported module|Failed to fetch|Importing a module script failed|ChunkLoadError/i.test(error.message)
    return (
      <div role="alert" className="flex flex-col items-center gap-3 px-6 py-14 text-center">
        <TriangleAlert className="h-6 w-6 text-warning" aria-hidden />
        <p className="font-medium">{chunkFailed ? 'This tool could not be loaded.' : 'Something went wrong in this tool.'}</p>
        <p className="max-w-md text-sm text-muted">
          {chunkFailed
            ? 'Part of the tool could not be downloaded — you may be offline, or the site was just updated. Reloading usually fixes it.'
            : 'Your files were not sent anywhere. Reload the page to start over.'}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-2 h-9 rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium shadow-soft hover:bg-surface-2"
        >
          Reload page
        </button>
      </div>
    )
  }
}
