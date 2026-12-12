import { createContext, useContext } from 'react';
import type { LandingTheme } from './theme';

/** The Landing Page's current theme, for the few parts that draw their own pixels (the canvases). */
export const LandingThemeContext = createContext<LandingTheme>('dark');

export const useLandingThemeValue = () => useContext(LandingThemeContext);
