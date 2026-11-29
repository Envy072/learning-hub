import { useLocation } from 'react-router-dom';

/** Exposes the current router location to tests (MemoryRouter has no address bar). */
export function LocationProbe() {
  const location = useLocation();
  return (
    <output data-testid="location" hidden>
      {location.pathname + location.search}
    </output>
  );
}
