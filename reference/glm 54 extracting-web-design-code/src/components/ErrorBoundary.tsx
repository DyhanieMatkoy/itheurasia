import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}
interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Eurasia marketplace error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-surface px-6 text-center">
          <div className="max-w-md rounded-lg border border-line bg-white p-8 shadow-card">
            <h1 className="text-[20px] font-bold text-ink">Something went wrong</h1>
            <p className="mt-2 text-[14px] text-muted">The page hit an unexpected error. Reload to start again.</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 h-10 rounded-md bg-brand px-5 text-[14px] font-semibold text-white hover:bg-brand-dark"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
