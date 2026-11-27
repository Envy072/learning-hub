import { BrowserRouter } from 'react-router-dom';
import type { AppState } from './types';
import { ToastProvider } from './context/ToastProvider';
import { AppStateProvider } from './context/AppStateProvider';
import { AppRoutes } from './AppRoutes';

/** Application shell: providers + router. Tests render <AppRoutes> inside a MemoryRouter instead. */
export default function App({ initialState }: { initialState?: AppState }) {
  return (
    <ToastProvider>
      <AppStateProvider initialState={initialState}>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AppStateProvider>
    </ToastProvider>
  );
}
