import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { LocationProbe } from './LocationProbe';
import type { AppState } from '../types';
import { ToastProvider } from '../context/ToastProvider';
import { AppStateProvider } from '../context/AppStateProvider';
import { AppRoutes } from '../AppRoutes';
import { createSeedState } from '../data/seed';

interface RenderOptions {
  route?: string;
  state?: AppState;
}

/** Renders the full app (providers + routes) at a given route. Defaults to the dashboard; the Landing Page is at `/`. */
export function renderApp({ route = '/dashboard', state = createSeedState() }: RenderOptions = {}) {
  const user = userEvent.setup();
  const result = render(
    <ToastProvider>
      <AppStateProvider initialState={state}>
        <MemoryRouter initialEntries={[route]}>
          <AppRoutes />
          <LocationProbe />
        </MemoryRouter>
      </AppStateProvider>
    </ToastProvider>,
  );
  return { user, state, ...result };
}

export function readStoredState(): AppState | null {
  const raw = localStorage.getItem('learning-hub:state');
  return raw ? (JSON.parse(raw) as AppState) : null;
}

/**
 * Runs `fn` with React's act() environment disabled so events are processed the way
 * a real browser processes them: React does not flush transitions between events.
 * Used to reproduce rapid-input races that act()-wrapped events would hide.
 */
export async function withoutAct(fn: () => void | Promise<void>) {
  const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
  const previous = env.IS_REACT_ACT_ENVIRONMENT;
  env.IS_REACT_ACT_ENVIRONMENT = false;
  try {
    await fn();
  } finally {
    env.IS_REACT_ACT_ENVIRONMENT = previous;
  }
}

/** Types into an input one character at a time with no pause, building on the field's current DOM value. */
export function typeRapidly(input: HTMLInputElement, text: string) {
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  for (const ch of text) {
    setValue.call(input, input.value + ch);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
