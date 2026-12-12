import { lazy, Suspense, useState } from 'react';
import { NETWORK_CITIES, NETWORK_ROUTES } from './globe/networkSize';
import { prefersReducedMotion, useInView, usePageVisible } from './motion';
import { useLandingThemeValue } from './themeContext';

// The globe and its map data (d3-geo, topojson-client, Natural Earth boundaries) load in their own chunk,
// only as the card approaches, so they never weigh on the page's first load.
const GlobeCanvas = lazy(() => import('./globe/GlobeCanvas'));

/** Still shown while the globe loads, and if it cannot: a plain sphere, never presented as interactive. */
function GlobePlaceholder() {
  return (
    <div className="lp-globe-placeholder flex h-full w-full items-center justify-center rounded-full" aria-hidden="true">
      <span className="text-xs text-lp-fg-subtle">Loading the globe…</span>
    </div>
  );
}

/**
 * Learning that isn't tied to a building: a real, draggable globe of country borders under an
 * illustrative network of routes between cities. The network is labelled as illustrative; no usage,
 * flight or traffic figures are shown, and it does not claim the portal is used in those places.
 */
export function GlobeCard() {
  const theme = useLandingThemeValue();
  const [reduced] = useState(prefersReducedMotion);
  const pageVisible = usePageVisible();
  const [setNear, near] = useInView<HTMLDivElement>({ threshold: 0, rootMargin: '600px 0px', once: true });
  const [setOnScreen, onScreen] = useInView<HTMLDivElement>({ threshold: 0.15 });

  return (
    <article className="group lp-bento relative flex flex-col overflow-hidden rounded-3xl border border-lp-border bg-lp-surface">
      <div
        ref={(el) => {
          setNear(el);
          setOnScreen(el);
        }}
        className="lp-globe-stage relative mx-auto aspect-square w-full max-w-[30rem] p-4 sm:p-6"
      >
        {near ? (
          <Suspense fallback={<GlobePlaceholder />}>
            <GlobeCanvas theme={theme} active={onScreen && pageVisible} reducedMotion={reduced} />
          </Suspense>
        ) : (
          <GlobePlaceholder />
        )}
        <span className="pointer-events-none absolute top-4 left-4 rounded-full border border-lp-border bg-lp-surface/80 px-2.5 py-1 text-[0.6875rem] font-medium text-lp-fg-muted sm:top-6 sm:left-6">
          Illustrative connectivity
        </span>
      </div>
      <div className="mt-auto p-6 pt-2 sm:p-8 sm:pt-2">
        <h3 className="font-display text-xl font-semibold tracking-tight text-lp-fg sm:text-2xl">Learning, wherever the team works</h3>
        <p className="mt-2 text-sm leading-relaxed text-lp-fg-muted sm:text-base">
          Most demo sessions run online, and the portal works in any modern browser, from a 320 px phone up.
        </p>
        <p id="globe-help" className="mt-3 text-xs leading-relaxed text-lp-fg-subtle">
          Drag to turn the globe. Point at a country to see its name and flag; click or tap to keep it selected, and click the sea or press Escape to clear it.
          With the globe focused, the arrow keys turn it, Enter selects the country facing you and Home returns to Manchester. The {NETWORK_ROUTES} routes
          between {NETWORK_CITIES} cities on six continents are illustrative connectivity: not flights, not usage data, and not places the
          portal is used.
        </p>
      </div>
    </article>
  );
}
