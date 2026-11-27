import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { AppState } from '../types';
import { ToastProvider } from '../context/ToastProvider';
import { AppStateProvider } from '../context/AppStateProvider';
import { AppRoutes } from '../AppRoutes';
import { createSeedState } from '../data/seed';

interface RenderOptions {
  route?: string;
  state?: AppState;
}

/** Renders the full app (providers + routes) at a given route. */
export function renderApp({ route = '/', state = createSeedState() }: RenderOptions = {}) {
  const user = userEvent.setup();
  const result = render(
    <ToastProvider>
      <AppStateProvider initialState={state}>
        <MemoryRouter initialEntries={[route]}>
          <AppRoutes />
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
