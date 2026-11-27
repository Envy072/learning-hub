import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { buttonClasses } from '../ui/styles';

interface Props {
  /** Changing this key (e.g. the pathname) clears the error so navigation recovers. */
  resetKey: string;
  onResetDemo: () => void;
  children: ReactNode;
}

interface State {
  error: Error | null;
  resetKey: string;
}

/** Keeps a failing page from blanking the whole app; the shell and navigation stay usable. */
export class RouteErrorBoundary extends Component<Props, State> {
  state: State = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey !== state.resetKey ? { error: null, resetKey: props.resetKey } : null;
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Learning Hub page error:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="rounded-card border border-red-200 bg-white p-8 text-center shadow-card">
        <AlertTriangle className="mx-auto h-10 w-10 text-red-600" aria-hidden="true" />
        <h1 className="mt-3 text-lg font-semibold text-slate-900">Something went wrong on this page</h1>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
          The rest of Learning Hub still works. Try reloading the page. If the problem continues, resetting the demo data usually fixes
          it.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" className={buttonClasses('primary')} onClick={() => window.location.reload()}>
            Reload page
          </button>
          <button type="button" className={buttonClasses('secondary')} onClick={this.props.onResetDemo}>
            Reset demo data
          </button>
        </div>
      </div>
    );
  }
}
