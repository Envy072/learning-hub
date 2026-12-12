import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { geoDistance, geoGraticule10, geoInterpolate, geoPath } from 'd3-geo';
import type { LineString } from 'geojson';
import { flagUrl } from './flags';
import { CITIES, ROUTES as ROUTE_LIST, type City } from './places';
import {
  ORIGIN,
  TILT_LIMIT,
  centreOf,
  countryAt,
  countryContaining,
  isVisible,
  loadCountries,
  makeProjection,
  rotateBy,
  rotationFacing,
  type Country,
  type Rotation,
} from './geo';

/**
 * The interactive globe, drawn on a canvas with an orthographic projection of real country boundaries.
 * Drag to turn it (across spins, up and down tilts; on touch screens only across, so vertical swipes
 * still scroll the page). Pointing at a country names it with its flag; clicking or tapping keeps it
 * selected until another is chosen, the sea is clicked or Escape is pressed. With focus, the arrow keys
 * turn it and Enter selects the country facing the visitor. An illustrative network of great-circle
 * routes covers it; a few carry a moving highlight and the hubs pulse gently. It turns slowly on its own
 * while idle and on screen; with reduced motion nothing moves by itself, and off screen or in a background
 * tab nothing is drawn. Animation state lives in refs: React renders only when the named country changes.
 */

export interface GlobeCanvasProps {
  theme: 'light' | 'dark';
  /** On screen and in a visible tab: the only time the globe animates. */
  active: boolean;
  reducedMotion: boolean;
}

const IDLE_SPEED = 5; // degrees per second
const RESUME_AFTER_MS = 1600;
const KEY_STEP: Record<string, [number, number]> = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] };

type RGB = readonly [number, number, number];

const PALETTE = {
  light: {
    glow: 'rgba(196, 149, 251, 0.28)',
    sphereInner: '#ffffff',
    sphereOuter: '#ebe6fb',
    graticule: 'rgba(95, 91, 208, 0.10)',
    land: '#dcd8ee',
    landStroke: '#ffffff',
    hover: '#b8a8fb',
    selected: '#8f7cf7',
    rim: 'rgba(95, 91, 208, 0.25)',
    // Route colours: violet, pink and the palette's ribbon violet, used in turn.
    routes: [[95, 91, 208], [248, 92, 183], [199, 72, 214]] as RGB[],
    primary: { alpha: 0.78, width: 1.35 },
    secondary: { alpha: 0.46, width: 0.9 },
    highlight: [248, 92, 183] as RGB,
    comet: [68, 31, 226] as RGB,
    marker: '#2b17f2',
    minor: '#6463f0',
  },
  dark: {
    glow: 'rgba(196, 149, 251, 0.22)',
    sphereInner: '#232769',
    sphereOuter: '#121545',
    graticule: 'rgba(196, 149, 251, 0.10)',
    land: '#3a3f86',
    landStroke: '#1a1e5a',
    hover: '#6c64c9',
    selected: '#8d74e6',
    rim: 'rgba(196, 149, 251, 0.35)',
    routes: [[196, 149, 251], [248, 92, 183], [246, 131, 156]] as RGB[],
    primary: { alpha: 0.85, width: 1.3 },
    secondary: { alpha: 0.42, width: 0.85 },
    highlight: [250, 173, 85] as RGB,
    comet: [255, 255, 255] as RGB,
    marker: '#f6f3fd',
    minor: '#c495fb',
  },
};

const rgba = ([r, g, b]: RGB, alpha: number) => `rgba(${r}, ${g}, ${b}, ${alpha})`;

const GRATICULE = geoGraticule10();

interface NetworkRoute {
  from: City;
  to: City;
  tier: 1 | 2;
  colour: number;
  line: LineString;
  at: (t: number) => [number, number];
  /** Prominent routes carry a moving highlight on their own, staggered cycle (ms). */
  comet: { period: number; offset: number } | null;
}

const lineBetween = (at: (t: number) => [number, number], start: number, end: number, steps: number): LineString => ({
  type: 'LineString',
  coordinates: Array.from({ length: steps + 1 }, (_, k) => at(start + ((end - start) * k) / steps)),
});

/** Great-circle routes, sampled densely enough to curve smoothly; d3 clips them at the horizon. */
const NETWORK: NetworkRoute[] = ROUTE_LIST.map(([a, b, tier], i) => {
  const from: City = CITIES[a];
  const to: City = CITIES[b];
  const at = geoInterpolate(from.coordinates, to.coordinates);
  const steps = Math.max(8, Math.round(geoDistance(from.coordinates, to.coordinates) * 40));
  const period = 7000 + ((i * 1373) % 5000);
  return {
    from,
    to,
    tier,
    colour: (i * 7) % 3,
    line: lineBetween(at, 0, 1, steps),
    at,
    comet: tier === 1 ? { period, offset: (i * 2311) % period } : null,
  };
});
const CITY_LIST: City[] = Object.values(CITIES);
const HUBS = CITY_LIST.filter((c) => c.hub);
/** Share of each cycle a highlight spends travelling; it rests for the remainder. */
const TRAVEL = 0.5;
const TAIL = 0.14;
const PULSE_MS = 2800;

/** Where the tooltip sits: beside its anchor, on whichever side keeps it over the globe's edge, not its middle. */
function placeTooltip(tip: HTMLElement, x: number, y: number, width: number) {
  const left = x > width * 0.6;
  tip.dataset.side = left ? 'left' : 'right';
  tip.dataset.below = y < 48 ? 'true' : 'false';
  tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
}

export default function GlobeCanvas({ theme, active, reducedMotion }: GlobeCanvasProps) {
  const countries = useMemo(() => loadCountries(), []);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Mutable animation state: never triggers a render on its own.
  const rotation = useRef<Rotation>(rotationFacing([10, 30]));
  const size = useRef({ width: 0, height: 0, dpr: 1 });
  const hovered = useRef<Country | null>(null);
  const hoverAt = useRef({ x: 0, y: 0 });
  const selected = useRef<{ country: Country; anchor: [number, number] } | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; moved: number; touch: boolean } | null>(null);
  const lastInteraction = useRef(-Infinity);
  const dirty = useRef(true);
  const themeRef = useRef(theme);

  const [shown, setShown] = useState<{ country: Country; selected: boolean } | null>(null);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    themeRef.current = theme;
    dirty.current = true;
  }, [theme]);

  const geometry = () => {
    const { width, height } = size.current;
    const radius = Math.max(10, Math.min(width, height) / 2 - 14);
    return { cx: width / 2, cy: height / 2, radius };
  };

  /** Shows the hovered country if there is one, otherwise the selected one; React renders only on change. */
  const syncTooltip = () => {
    const country = hovered.current ?? selected.current?.country ?? null;
    const isSelected = !!country && !hovered.current;
    setShown((prev) => (prev?.country.id === country?.id && prev?.selected === isSelected ? prev : country ? { country, selected: isSelected } : null));
    const tip = tooltipRef.current;
    if (tip && hovered.current) {
      tip.dataset.occluded = 'false';
      placeTooltip(tip, hoverAt.current.x, hoverAt.current.y, size.current.width);
    }
  };

  const setCountry = (country: Country | null, at?: { x: number; y: number }) => {
    if (hovered.current?.id !== country?.id) dirty.current = true;
    hovered.current = country;
    if (at) hoverAt.current = at;
    syncTooltip();
  };

  const select = (country: Country | null, anchor?: [number, number]) => {
    selected.current = country && anchor ? { country, anchor } : null;
    dirty.current = true;
    syncTooltip();
  };

  // Size the canvas to its box (capped at 2× for sharpness without the cost of 3×).
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const measure = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size.current = { width: rect.width, height: rect.height, dpr };
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      dirty.current = true;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  // Drawing and the idle spin. The loop runs only while active; otherwise frames are drawn on demand.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    let frame = 0;
    let last = performance.now();

    const draw = (now: number, animate: boolean) => {
      if (!ctx || !canvas) return;
      const colours = PALETTE[themeRef.current];
      const { dpr } = size.current;
      const { cx, cy, radius } = geometry();
      const projection = makeProjection(rotation.current, cx, cy, radius);
      const path = geoPath(projection, ctx);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.current.width, size.current.height);

      // Atmosphere and sphere.
      const halo = ctx.createRadialGradient(cx, cy, radius * 0.9, cx, cy, radius * 1.12);
      halo.addColorStop(0, colours.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.12, 0, Math.PI * 2);
      ctx.fill();
      const sphere = ctx.createRadialGradient(cx - radius * 0.35, cy - radius * 0.4, radius * 0.1, cx, cy, radius);
      sphere.addColorStop(0, colours.sphereInner);
      sphere.addColorStop(1, colours.sphereOuter);
      ctx.fillStyle = sphere;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      path(GRATICULE);
      ctx.strokeStyle = colours.graticule;
      ctx.lineWidth = 0.6;
      ctx.stroke();

      // Countries, with the selected and the pointed-at ones highlighted.
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = colours.landStroke;
      const selectedId = selected.current?.country.id;
      for (const country of countries) {
        ctx.beginPath();
        path(country.feature);
        ctx.fillStyle = colours.land;
        ctx.fill();
        ctx.stroke();
      }
      // Highlights go on top, so a country inside an overlapping outline still shows fully.
      const highlights: Array<[Country | null | undefined, string]> = [
        [selectedId !== hovered.current?.id ? selected.current?.country : null, colours.selected],
        [hovered.current, colours.hover],
      ];
      for (const [country, fill] of highlights) {
        if (!country) continue;
        ctx.beginPath();
        path(country.feature);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.stroke();
      }

      // The illustrative network: quiet regional routes first, the prominent ones over them, and any route
      // touching the country being looked at brought forward.
      const activeCode = (hovered.current ?? selected.current?.country)?.code ?? null;
      const touches = (route: NetworkRoute) => !!activeCode && (route.from.country === activeCode || route.to.country === activeCode);
      for (const tier of [2, 1] as const) {
        const style = tier === 1 ? colours.primary : colours.secondary;
        ctx.lineWidth = style.width;
        for (const route of NETWORK) {
          if (route.tier !== tier || touches(route)) continue;
          ctx.beginPath();
          path(route.line);
          ctx.strokeStyle = rgba(colours.routes[route.colour], style.alpha);
          ctx.stroke();
        }
      }
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = rgba(colours.highlight, 0.95);
      for (const route of NETWORK) {
        if (!touches(route)) continue;
        ctx.beginPath();
        path(route.line);
        ctx.stroke();
      }

      // Moving highlights on the prominent routes, each on its own cycle, so only a few travel at once.
      if (animate) {
        ctx.lineCap = 'round';
        for (const route of NETWORK) {
          if (!route.comet) continue;
          const progress = ((now + route.comet.offset) % route.comet.period) / (route.comet.period * TRAVEL);
          if (progress > 1) continue;
          const segments: Array<[number, number, number]> = [
            [progress - TAIL, progress - TAIL * 0.6, 0.2],
            [progress - TAIL * 0.6, progress - TAIL * 0.25, 0.5],
            [progress - TAIL * 0.25, progress, 0.95],
          ];
          ctx.lineWidth = 2;
          for (const [start, end, alpha] of segments) {
            if (end <= 0) continue;
            ctx.beginPath();
            path(lineBetween(route.at, Math.max(0, start), end, 4));
            ctx.strokeStyle = rgba(colours.comet, alpha);
            ctx.stroke();
          }
          const head = route.at(progress);
          const point = isVisible(rotation.current, head) ? projection(head) : null;
          if (point) {
            ctx.beginPath();
            ctx.arc(point[0], point[1], 2.2, 0, Math.PI * 2);
            ctx.fillStyle = rgba(colours.comet, 1);
            ctx.fill();
          }
        }
        ctx.lineCap = 'butt';
      }

      // City nodes on the visible side; the hubs pulse while animated, each at its own moment.
      for (const city of CITY_LIST) {
        if (!isVisible(rotation.current, city.coordinates)) continue;
        const point = projection(city.coordinates);
        if (!point) continue;
        ctx.beginPath();
        ctx.arc(point[0], point[1], city.hub ? 3.2 : 1.9, 0, Math.PI * 2);
        ctx.fillStyle = city.hub ? colours.marker : colours.minor;
        ctx.fill();
        if (!city.hub) continue;
        ctx.beginPath();
        ctx.arc(point[0], point[1], 6.5, 0, Math.PI * 2);
        ctx.strokeStyle = colours.rim;
        ctx.lineWidth = 1;
        ctx.stroke();
        if (animate) {
          const phase = ((now + HUBS.indexOf(city) * 730) % PULSE_MS) / PULSE_MS;
          ctx.beginPath();
          ctx.arc(point[0], point[1], 3.5 + phase * 11, 0, Math.PI * 2);
          ctx.strokeStyle = rgba(colours.routes[0], (1 - phase) * 0.5);
          ctx.stroke();
        }
      }

      // A selected country's label stays pinned to where it was chosen, hidden while that is out of sight.
      const tip = tooltipRef.current;
      if (tip && !hovered.current && selected.current) {
        const anchor = selected.current.anchor;
        const point = isVisible(rotation.current, anchor) ? projection(anchor) : null;
        tip.dataset.occluded = point ? 'false' : 'true';
        if (point) placeTooltip(tip, point[0], point[1], size.current.width);
      }

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = colours.rim;
      ctx.lineWidth = 1;
      ctx.stroke();
      dirty.current = false;
    };

    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      if (!reducedMotion) {
        // Ease back into the idle spin after the visitor lets go.
        const since = now - lastInteraction.current;
        const ease = drag.current || since < RESUME_AFTER_MS ? 0 : Math.min(1, (since - RESUME_AFTER_MS) / 1200);
        if (ease > 0) rotation.current = [rotation.current[0] + IDLE_SPEED * dt * ease, rotation.current[1]];
        // Highlights and pulses move every frame.
        dirty.current = true;
      }
      if (dirty.current) draw(now, !reducedMotion);
      frame = requestAnimationFrame(tick);
    };

    // Off screen or in a background tab: one still frame, then nothing until it is back.
    if (active) frame = requestAnimationFrame(tick);
    else draw(performance.now(), false);
    return () => cancelAnimationFrame(frame);
    // `countries` never changes; geometry reads refs.
  }, [active, reducedMotion, countries]);

  const localPoint = (event: ReactPointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const inspect = (x: number, y: number) => {
    const { cx, cy, radius } = geometry();
    setCountry(countryAt(countries, rotation.current, x, y, cx, cy, radius), { x, y });
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const touch = event.pointerType === 'touch';
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: 0, touch };
    lastInteraction.current = performance.now();
    if (!touch) event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const current = drag.current;
    const { x, y } = localPoint(event);
    // A mouse released outside the window can leave a drag behind: no button held means it is over.
    if (current && !current.touch && event.buttons === 0) drag.current = null;
    else if (current && current.id === event.pointerId) {
      const dx = event.clientX - current.x;
      const dy = current.touch ? 0 : event.clientY - current.y;
      current.x = event.clientX;
      current.y = event.clientY;
      current.moved += Math.abs(dx) + Math.abs(dy);
      rotation.current = rotateBy(rotation.current, dx, dy);
      lastInteraction.current = performance.now();
      dirty.current = true;
      if (current.moved > 4) setCountry(null);
      return;
    }
    if (event.pointerType === 'mouse') inspect(x, y);
  };

  const endDrag = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    drag.current = null;
    lastInteraction.current = performance.now();
    // A click or tap (no real movement) selects the country under it; the sea or the space around the
    // globe clears the selection, and so does choosing the selected country again.
    if (current.moved <= 4 && event.type === 'pointerup') {
      const { x, y } = localPoint(event);
      const { cx, cy, radius } = geometry();
      const country = countryAt(countries, rotation.current, x, y, cx, cy, radius);
      if (!country || country.id === selected.current?.country.id) {
        const had = !!selected.current;
        select(null);
        if (had) setAnnouncement('Selection cleared');
        return;
      }
      const anchor = makeProjection(rotation.current, cx, cy, radius).invert?.([x, y]) as [number, number];
      if (!current.touch) hovered.current = null;
      select(country, anchor);
      setAnnouncement(`Selected ${country.name}`);
    }
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const centre = centreOf(rotation.current);
      const country = countryContaining(countries, centre);
      hovered.current = null;
      select(country, centre);
      setAnnouncement(country ? `Selected ${country.name}` : 'Nothing to select: open sea');
      return;
    }
    if (event.key === 'Escape' && selected.current) {
      event.preventDefault();
      select(null);
      setAnnouncement('Selection cleared');
      return;
    }
    const step = KEY_STEP[event.key];
    const home = event.key === 'Home';
    if (!step && !home) return;
    event.preventDefault();
    if (home) rotation.current = rotationFacing(ORIGIN.coordinates);
    if (step) {
      const [dLambda, dPhi] = step;
      rotation.current = [rotation.current[0] - dLambda, Math.max(-TILT_LIMIT, Math.min(TILT_LIMIT, rotation.current[1] - dPhi))];
    }
    lastInteraction.current = performance.now();
    dirty.current = true;
    // Name what is now facing the visitor, at the centre of the globe.
    const country = countryContaining(countries, centreOf(rotation.current));
    const { cx, cy } = geometry();
    setCountry(country, { x: cx, y: cy });
    setAnnouncement(country ? `Facing ${country.name}` : 'Facing open sea');
  };

  return (
    <div
      ref={wrapRef}
      className="lp-globe relative h-full w-full rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lp-focus"
      tabIndex={0}
      role="group"
      aria-roledescription="interactive globe"
      aria-label="Globe of the world with country borders"
      aria-describedby="globe-help"
      onKeyDown={onKeyDown}
      onBlur={() => setCountry(null)}
    >
      <canvas
        ref={canvasRef}
        data-testid="globe-canvas"
        className="block h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse' && !drag.current) setCountry(null);
        }}
        aria-hidden="true"
      />
      <div
        ref={tooltipRef}
        role="tooltip"
        data-shown={shown ? 'true' : 'false'}
        data-selected={shown?.selected ? 'true' : 'false'}
        data-occluded="false"
        data-side="right"
        className="lp-globe-tip pointer-events-none absolute top-0 left-0 z-10"
      >
        <span className="lp-globe-tip-body flex items-center gap-2 rounded-lg border border-lp-border bg-lp-surface py-1 pr-2.5 pl-1.5 text-xs font-semibold whitespace-nowrap text-lp-fg shadow-[var(--lp-shadow)]">
          {shown && flagUrl(shown.country.code) ? (
            <img
              key={shown.country.code}
              src={flagUrl(shown.country.code)!}
              alt=""
              width={20}
              height={15}
              decoding="async"
              data-testid="globe-flag"
              className="h-[15px] w-5 shrink-0 rounded-[2px] object-cover ring-1 ring-black/10"
            />
          ) : null}
          {shown?.country.name}
        </span>
      </div>
      <p className="sr-only" role="status">
        {announcement}
      </p>
    </div>
  );
}
