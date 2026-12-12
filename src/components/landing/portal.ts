import { createContext, useContext } from 'react';

/**
 * The Landing Page root element. Landing dialogs are portalled into it (not into <body>) so they inherit
 * the active Landing theme variables.
 */
export const LandingPortalContext = createContext<HTMLElement | null>(null);

export function useLandingPortal(): HTMLElement | null {
  return useContext(LandingPortalContext);
}
