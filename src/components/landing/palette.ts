/**
 * The Stripe-derived colour palette used by the Landing Page, with where each value came from and what it
 * is used for. The values live in `src/index.css` (`--stripe-*`); the tests check that every entry here is
 * defined there with exactly this value and used at least once.
 *
 * All values are estimates sampled from a screen recording of stripe.com (compressed video), not official
 * brand values. `study` entries are documented in Desktop/Stripe-Design-Analysis/design-analysis.md;
 * `sampled` entries were measured from the same recording for this implementation (5 × 5-pixel averages)
 * because the study describes the gradient hues in words only.
 */
export interface PaletteColour {
  token: string;
  hex: string;
  source: 'study' | 'sampled';
  /** Where in the recording it was measured. */
  origin: string;
  use: string;
}

export const STRIPE_PALETTE: PaletteColour[] = [
  { token: 'canvas', hex: '#FDFDFD', source: 'study', origin: 'Hero background, 0:19', use: 'Light page background; text on the dark theme' },
  { token: 'mist', hex: '#F5F7FA', source: 'study', origin: 'Bento, footer and closing CTA background, 2:38 and 8:22', use: 'Light alternate section background' },
  { token: 'action', hex: '#2B17F2', source: 'study', origin: '“Get started” button, 0:19', use: 'Light primary buttons, accent text, focus ring, card indicators, chip icons' },
  { token: 'night', hex: '#010359', source: 'study', origin: 'Stats “Night” theme, top edge, 4:52', use: 'Light primary hover; Engineering band on the dark theme' },
  { token: 'glow', hex: '#5F5BD0', source: 'study', origin: 'Stats “Night” theme, central glow, 4:52', use: 'Dark primary buttons; Engineering band glow' },
  { token: 'deep', hex: '#07092E', source: 'study', origin: 'Developer band, 6:38', use: 'Dark page background; light text colour; Engineering band on the light theme' },
  { token: 'ribbon-orange', hex: '#F98A02', source: 'sampled', origin: 'Hero ribbon, 0:19', use: 'Ribbon gradient (header rule, hero aurora); journey “Find” stage' },
  { token: 'ribbon-amber', hex: '#FAAD55', source: 'sampled', origin: 'Hero ribbon, 0:19', use: 'Ribbon gradient; hero aurora' },
  { token: 'ribbon-coral', hex: '#F85963', source: 'sampled', origin: 'Hero ribbon, 0:19', use: 'Ribbon gradient; hero aurora; tour-to-features thread and bridge edge' },
  { token: 'ribbon-pink', hex: '#F85CB7', source: 'sampled', origin: 'Hero ribbon, 0:19', use: 'Ribbon gradient; journey “Progress” stage; bridge edge' },
  { token: 'ribbon-violet', hex: '#C748D6', source: 'sampled', origin: 'Hero ribbon, 0:19', use: 'Ribbon gradient; hero aurora; thread and bridge edge' },
  { token: 'ribbon-indigo', hex: '#441FE2', source: 'sampled', origin: 'Hero ribbon, 0:19', use: 'Ribbon gradient; journey “Plan” stage on the light theme; Engineering band glow' },
  { token: 'day-lavender', hex: '#F3E7FD', source: 'sampled', origin: 'Stats “Daytime” background, 4:46', use: 'Journey wash; feature icon chips' },
  { token: 'day-core', hex: '#EA7BAF', source: 'sampled', origin: 'Stats “Daytime” core, 4:46', use: 'Journey wash' },
  { token: 'sunrise-cream', hex: '#FCF4E7', source: 'sampled', origin: 'Stats “Sunrise” background, 5:00', use: 'Closing call to action' },
  { token: 'sunrise-peach', hex: '#F5AE65', source: 'sampled', origin: 'Stats “Sunrise” middle, 5:00', use: 'Closing call to action' },
  { token: 'sunrise-rose', hex: '#F6839C', source: 'sampled', origin: 'Stats “Sunrise” core, 5:00', use: 'Closing call to action' },
  { token: 'predawn-mist', hex: '#F6F3FD', source: 'sampled', origin: 'Stats “Pre-dawn” background, 4:56', use: 'Product tour stage floor' },
  { token: 'predawn-lilac', hex: '#C495FB', source: 'sampled', origin: 'Stats “Pre-dawn” middle, 4:56', use: 'Dark accent text and focus ring; journey “Plan” stage on the dark theme; stage floor; journey wash' },
  { token: 'predawn-blue', hex: '#6463F0', source: 'sampled', origin: 'Stats “Pre-dawn” core, 4:56', use: 'Dark primary hover; stage floor' },
];
