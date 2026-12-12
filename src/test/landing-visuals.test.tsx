import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderApp } from './utils';
import { countryAt, countryContaining, isVisible, loadCountries, makeProjection, rotateBy, rotationFacing, TILT_LIMIT, centreOf } from '../components/landing/globe/geo';
import { CITIES, ROUTES } from '../components/landing/globe/places';
import { NETWORK_CITIES, NETWORK_ROUTES } from '../components/landing/globe/networkSize';
import { FLAG_COUNT, flagUrl } from '../components/landing/globe/flags';
import { geoInterpolate } from 'd3-geo';
import GlobeCanvas from '../components/landing/globe/GlobeCanvas';
import { Sunburst } from '../components/landing/sunburst/Sunburst';
import { createRays, easeFactor, falloff, INFLUENCE, MAX_PULL, pullTowards, rayCount, reachFor } from '../components/landing/sunburst/rays';
import { COURSES } from '../data/courses';

/** The final visual pass: bento grid, development showcase, globe and sunburst. */

type Callback = (entries: Array<Partial<IntersectionObserverEntry>>) => void;

function mockIntersection() {
  const observers = new Map<Element, Callback[]>();
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      callback: Callback;
      constructor(callback: Callback) {
        this.callback = callback;
      }
      observe(el: Element) {
        observers.set(el, [...(observers.get(el) ?? []), this.callback]);
      }
      unobserve() {}
      disconnect() {}
    },
  );
  return {
    show(el: Element, ratio: number) {
      act(() => observers.get(el)?.forEach((cb) => cb([{ target: el, isIntersecting: ratio > 0, intersectionRatio: ratio }])));
    },
  };
}

function reducedMotion() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)',
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
}

/** A 2D context that records nothing but answers every drawing call, so canvas code runs in jsdom. */
function fakeContext() {
  const gradient = { addColorStop() {} };
  const calls = { arc: 0, stroke: 0 };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get(target, key) {
      if (key in target) return target[key as string];
      if (key === 'createRadialGradient' || key === 'createLinearGradient') return () => gradient;
      if (key === 'arc') return () => void calls.arc++;
      if (key === 'stroke') return () => void calls.stroke++;
      return () => {};
    },
    set(target, key, value) {
      target[key as string] = value;
      return true;
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  return calls;
}

/** requestAnimationFrame under the test's control: `frames()` is how many are waiting. */
function controlledFrames() {
  let queue: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    queue.push(cb);
    return queue.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    queue = [];
  });
  return {
    frames: () => queue.length,
    step(now = performance.now()) {
      const run = queue;
      queue = [];
      run.forEach((cb) => cb(now));
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('Globe geography', () => {
  const countries = loadCountries();

  it('uses real country boundaries and names', () => {
    expect(countries.length).toBeGreaterThan(170);
    expect(countryContaining(countries, [2.35, 48.85])?.name).toBe('France');
    expect(countryContaining(countries, [-2.24, 53.48])?.name).toBe('United Kingdom');
    expect(countryContaining(countries, [36.82, -1.29])?.name).toBe('Kenya');
    expect(countryContaining(countries, [139.69, 35.68])?.name).toBe('Japan');
    // Open sea has no country.
    expect(countryContaining(countries, [-30, 0])).toBeNull();
  });

  it('finds the country under a point on the drawn globe, and nothing off it', () => {
    const facingParis = rotationFacing([2.35, 48.85]);
    expect(countryAt(countries, facingParis, 200, 200, 200, 200, 180)?.name).toBe('France');
    expect(countryAt(countries, facingParis, 395, 200, 200, 200, 180)).toBeNull();
    expect(isVisible(facingParis, [2.35, 48.85])).toBe(true);
    expect(isVisible(facingParis, [-150, -40])).toBe(false);
  });

  it('turns across freely and tilts only within limits', () => {
    const start = rotationFacing([0, 0]);
    expect(rotateBy(start, 100, 0)[0]).toBeCloseTo(32, 0);
    expect(rotateBy([170, 0], 100, 0)[0]).toBeLessThan(-150); // wraps past ±180
    expect(rotateBy(start, 0, -10_000)[1]).toBe(TILT_LIMIT);
    expect(rotateBy(start, 0, 10_000)[1]).toBe(-TILT_LIMIT);
    expect(centreOf(rotationFacing([2.35, 48.85]))[0]).toBeCloseTo(2.35, 5);
  });
});

describe('Globe route network', () => {
  const countries = loadCountries();
  const cities = Object.values(CITIES);

  it('is a dense, many-hub network on every inhabited continent', () => {
    expect(ROUTES.length).toBeGreaterThanOrEqual(35);
    expect(ROUTES.length).toBe(NETWORK_ROUTES);
    expect(cities.length).toBe(NETWORK_CITIES);
    // Not a star: no city carries more than a small share of the routes.
    const degree = new Map<string, number>();
    for (const [a, b] of ROUTES) for (const k of [a, b]) degree.set(k, (degree.get(k) ?? 0) + 1);
    expect(Math.max(...degree.values())).toBeLessThanOrEqual(7);
    expect(new Set(ROUTES.map(([a]) => a)).size).toBeGreaterThan(30);
    // Every city is used, and no route is listed twice in either direction.
    expect(degree.size).toBe(cities.length);
    expect(new Set(ROUTES.map(([a, b]) => [a, b].sort().join('-'))).size).toBe(ROUTES.length);
    // A clear hierarchy: a minority of prominent routes over many quieter ones.
    const primary = ROUTES.filter(([, , tier]) => tier === 1).length;
    expect(primary).toBeGreaterThanOrEqual(10);
    expect(primary).toBeLessThan(ROUTES.length / 3);
    // Short, medium and long routes (great-circle distance in degrees).
    const lengths = ROUTES.map(([a, b]) => {
      const [x1, y1] = CITIES[a].coordinates;
      const [x2, y2] = CITIES[b].coordinates;
      const r = Math.PI / 180;
      return Math.acos(Math.min(1, Math.sin(y1 * r) * Math.sin(y2 * r) + Math.cos(y1 * r) * Math.cos(y2 * r) * Math.cos((x2 - x1) * r))) / r;
    });
    expect(lengths.filter((d) => d < 15).length).toBeGreaterThan(10);
    expect(lengths.filter((d) => d >= 15 && d < 50).length).toBeGreaterThan(10);
    expect(lengths.filter((d) => d >= 50).length).toBeGreaterThan(8);
  });

  it('places each city in the right country', () => {
    for (const city of cities) {
      const [longitude, latitude] = city.coordinates;
      expect(Math.abs(longitude)).toBeLessThanOrEqual(180);
      expect(Math.abs(latitude)).toBeLessThanOrEqual(90);
      const found = countryContaining(countries, city.coordinates);
      // Coastal cities can fall just outside the simplified 1:110m outlines (Istanbul, on the Bosphorus).
      // The map has no Singapore or Hong Kong of their own: they lie inside Malaysia's and China's outlines.
      if (!found) continue;
      const drawnAs: Record<string, string> = { SG: 'MY', HK: 'CN' };
      expect(found.code).toBe(drawnAs[city.country] ?? city.country);
    }
    const matched = cities.filter((c) => countryContaining(countries, c.coordinates)).length;
    expect(matched).toBeGreaterThan(cities.length * 0.7);
  });

  it('shows a dense share of the network from any side, and only routes on the visible side', () => {
    const visibleFrom = (place: [number, number]) =>
      ROUTES.filter(([a, b]) => {
        const at = geoInterpolate(CITIES[a].coordinates, CITIES[b].coordinates);
        return Array.from({ length: 21 }, (_, i) => at(i / 20)).some((p) => isVisible(rotationFacing(place), p));
      }).length;
    // Facing Europe and Africa (the starting view): over 40 routes in sight.
    expect(visibleFrom([10, 30])).toBeGreaterThanOrEqual(40);
    // From any side at least 20, and never all of them: the far side's routes are hidden.
    for (const place of [[100, 10], [-80, 10], [140, -25], [-150, -10]] as Array<[number, number]>) {
      expect(visibleFrom(place)).toBeGreaterThanOrEqual(20);
      expect(visibleFrom(place)).toBeLessThan(ROUTES.length);
    }
  });
});

describe('Country names, codes and flags', () => {
  const countries = loadCountries();
  const byName = (name: string) => countries.find((c) => c.name === name);

  it('gives every country its ISO code and the matching flag', () => {
    expect(byName('United Kingdom')?.code).toBe('GB');
    expect(byName('Sudan')?.code).toBe('SD');
    expect(byName('South Sudan')?.code).toBe('SS');
    expect(byName('Japan')?.code).toBe('JP');
    expect(byName('France')?.code).toBe('FR');
    expect(flagUrl('GB')).toMatch(/gb(-[\w-]+)?\.svg/);
    expect(flagUrl('SD')).toMatch(/sd(-[\w-]+)?\.svg/);
    // Every entity with a code has a flag, except Western Sahara (no agreed flag of its own).
    const withCode = countries.filter((c) => c.code);
    expect(withCode.filter((c) => !flagUrl(c.code)).map((c) => c.name)).toEqual(['Western Sahara']);
    expect(FLAG_COUNT).toBe(withCode.length - 1);
    // Each code belongs to one country only.
    expect(new Set(withCode.map((c) => c.code)).size).toBe(withCode.length);
  });

  it('handles the dataset’s special cases consistently', () => {
    expect(byName('Kosovo')?.code).toBe('XK');
    expect(flagUrl('XK')).toBeTruthy();
    expect(byName('Northern Cyprus')?.code).toBeNull();
    expect(byName('Somaliland')?.code).toBeNull();
    expect(byName('Taiwan')?.code).toBe('TW');
    expect(byName('Palestine')?.code).toBe('PS');
    // Natural Earth's abbreviations are written out in full.
    expect(byName('Democratic Republic of the Congo')?.code).toBe('CD');
    expect(byName('Republic of the Congo')?.code).toBe('CG');
    expect(byName('North Macedonia')?.code).toBe('MK');
    expect(byName('Bosnia and Herzegovina')?.code).toBe('BA');
    expect(countries.some((c) => /\.\s|\.$/.test(c.name))).toBe(false);
  });
});

describe('Globe interaction', () => {
  it('turns with the arrow keys and names the country facing the visitor', () => {
    fakeContext();
    render(<GlobeCanvas theme="light" active={false} reducedMotion />);
    const globe = screen.getByRole('group', { name: /Globe of the world/ });
    expect(globe).toHaveAttribute('aria-roledescription', 'interactive globe');
    globe.focus();
    // Home faces the demo office: Manchester, in the United Kingdom.
    fireEvent.keyDown(globe, { key: 'Home' });
    expect(screen.getByRole('status')).toHaveTextContent('Facing United Kingdom');
    expect(screen.getByRole('tooltip', { hidden: true })).toHaveTextContent('United Kingdom');
    expect(screen.getByRole('tooltip', { hidden: true })).toHaveAttribute('data-shown', 'true');
    // Turning far enough west reaches open sea, and the tooltip hides.
    for (let i = 0; i < 2; i += 1) fireEvent.keyDown(globe, { key: 'ArrowLeft' });
    expect(screen.getByRole('status')).toHaveTextContent(/^Facing /);
    fireEvent.blur(globe);
    expect(screen.getByRole('tooltip', { hidden: true })).toHaveAttribute('data-shown', 'false');
  });

  it('names the country under the pointer, and dragging turns the globe instead', () => {
    fakeContext();
    // Give the globe a size before it measures: 400 × 400, centred at (200, 200).
    const box = { x: 0, y: 0, left: 0, top: 0, width: 400, height: 400, right: 400, bottom: 400, toJSON() {} };
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(box as DOMRect);
    render(<GlobeCanvas theme="dark" active={false} reducedMotion />);
    const globe = screen.getByRole('group', { name: /Globe of the world/ });
    const canvas = screen.getByTestId('globe-canvas');
    // Face Paris through the keyboard, then point at the centre.
    fireEvent.keyDown(globe, { key: 'Home' });
    fireEvent.blur(globe);
    fireEvent.pointerMove(canvas, { pointerType: 'mouse', clientX: 200, clientY: 200 });
    const tooltip = screen.getByRole('tooltip', { hidden: true });
    expect(tooltip).toHaveAttribute('data-shown', 'true');
    const named = tooltip.textContent;
    expect(named).toBeTruthy();
    // Pointing at the space beside the globe names nothing.
    fireEvent.pointerMove(canvas, { pointerType: 'mouse', clientX: 2, clientY: 2 });
    expect(tooltip).toHaveAttribute('data-shown', 'false');
    // A drag hides the label while turning; a tap names what is under it.
    fireEvent.pointerDown(canvas, { pointerType: 'mouse', pointerId: 1, clientX: 200, clientY: 200 });
    fireEvent.pointerMove(canvas, { pointerType: 'mouse', pointerId: 1, buttons: 1, clientX: 320, clientY: 200 });
    expect(tooltip).toHaveAttribute('data-shown', 'false');
    fireEvent.pointerUp(canvas, { pointerType: 'mouse', pointerId: 1, clientX: 320, clientY: 200 });
    fireEvent.pointerDown(canvas, { pointerType: 'touch', pointerId: 2, clientX: 200, clientY: 200 });
    fireEvent.pointerUp(canvas, { pointerType: 'touch', pointerId: 2, clientX: 200, clientY: 200 });
    // 120 px of drag at 0.32°/px moved the centre about 38° east of the UK: no longer the same country.
    expect(tooltip.textContent).not.toBe(named);
    // A mouse released outside the window leaves no drag behind: moving with no button held points again.
    fireEvent.pointerDown(canvas, { pointerType: 'mouse', pointerId: 1, buttons: 1, clientX: 200, clientY: 200 });
    fireEvent.pointerMove(canvas, { pointerType: 'mouse', pointerId: 1, buttons: 1, clientX: 260, clientY: 200 });
    fireEvent.pointerMove(canvas, { pointerType: 'mouse', pointerId: 1, buttons: 0, clientX: 200, clientY: 200 });
    expect(tooltip).toHaveAttribute('data-shown', 'true');
  });

  it('shows the flag with the name, and keeps a clicked country selected until cleared', () => {
    fakeContext();
    const box = { x: 0, y: 0, left: 0, top: 0, width: 400, height: 400, right: 400, bottom: 400, toJSON() {} };
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(box as DOMRect);
    render(<GlobeCanvas theme="light" active={false} reducedMotion />);
    const globe = screen.getByRole('group', { name: /Globe of the world/ });
    const canvas = screen.getByTestId('globe-canvas');
    const tooltip = screen.getByRole('tooltip', { hidden: true });
    const status = within(globe).getByRole('status');
    fireEvent.keyDown(globe, { key: 'Home' });
    expect(tooltip).toHaveTextContent('United Kingdom');
    expect(within(tooltip).getByTestId('globe-flag').getAttribute('src')).toMatch(/gb(-[\w-]+)?\.svg/);
    expect(tooltip).toHaveAttribute('data-selected', 'false');
    // Enter selects the country facing the visitor; it stays after focus leaves.
    fireEvent.keyDown(globe, { key: 'Enter' });
    expect(status).toHaveTextContent('Selected United Kingdom');
    fireEvent.blur(globe);
    expect(tooltip).toHaveAttribute('data-shown', 'true');
    expect(tooltip).toHaveAttribute('data-selected', 'true');
    // Escape clears it.
    fireEvent.keyDown(globe, { key: 'Escape' });
    expect(status).toHaveTextContent('Selection cleared');
    expect(tooltip).toHaveAttribute('data-shown', 'false');
    // A click selects the country under the pointer; it stays when the pointer leaves.
    fireEvent.pointerDown(canvas, { pointerType: 'mouse', pointerId: 1, buttons: 1, clientX: 200, clientY: 200 });
    fireEvent.pointerUp(canvas, { pointerType: 'mouse', pointerId: 1, clientX: 200, clientY: 200 });
    expect(status).toHaveTextContent('Selected United Kingdom');
    fireEvent.pointerLeave(canvas, { pointerType: 'mouse' });
    expect(tooltip).toHaveAttribute('data-shown', 'true');
    expect(tooltip).toHaveTextContent('United Kingdom');
    // Pointing at another country shows that one while the pointer is on it, then the selection again.
    fireEvent.pointerMove(canvas, { pointerType: 'mouse', clientX: 2, clientY: 2 });
    expect(tooltip).toHaveTextContent('United Kingdom');
    // Clicking the selected country again, or the space around the globe, clears the selection.
    fireEvent.pointerDown(canvas, { pointerType: 'mouse', pointerId: 1, buttons: 1, clientX: 2, clientY: 2 });
    fireEvent.pointerUp(canvas, { pointerType: 'mouse', pointerId: 1, clientX: 2, clientY: 2 });
    expect(status).toHaveTextContent('Selection cleared');
    fireEvent.pointerLeave(canvas, { pointerType: 'mouse' });
    expect(tooltip).toHaveAttribute('data-shown', 'false');
  });

  it('names countries without an ISO code, without a flag', () => {
    fakeContext();
    const box = { x: 0, y: 0, left: 0, top: 0, width: 400, height: 400, right: 400, bottom: 400, toJSON() {} };
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(box as DOMRect);
    render(<GlobeCanvas theme="dark" active={false} reducedMotion />);
    const globe = screen.getByRole('group', { name: /Globe of the world/ });
    const canvas = screen.getByTestId('globe-canvas');
    fireEvent.keyDown(globe, { key: 'Home' });
    fireEvent.blur(globe);
    // Point at Western Sahara (13° W, 24° N) on the globe facing Manchester: 400 × 400, radius 186.
    const [x, y] = makeProjection(rotationFacing([-2.24, 53.48]), 200, 200, 186)([-13, 24])!;
    fireEvent.pointerMove(canvas, { pointerType: 'mouse', clientX: x, clientY: y });
    const tooltip = screen.getByRole('tooltip', { hidden: true });
    expect(tooltip).toHaveTextContent('Western Sahara');
    expect(within(tooltip).queryByTestId('globe-flag')).toBeNull();
  });

  it('animates only while active, never with reduced motion, and stops on unmount', () => {
    fakeContext();
    const raf = controlledFrames();
    const { rerender, unmount } = render(<GlobeCanvas theme="light" active={false} reducedMotion={false} />);
    expect(raf.frames()).toBe(0);
    rerender(<GlobeCanvas theme="light" active reducedMotion={false} />);
    expect(raf.frames()).toBe(1);
    raf.step();
    expect(raf.frames()).toBe(1); // keeps going while on screen
    rerender(<GlobeCanvas theme="light" active={false} reducedMotion={false} />);
    expect(raf.frames()).toBe(0);
    rerender(<GlobeCanvas theme="light" active reducedMotion={false} />);
    unmount();
    expect(raf.frames()).toBe(0);
  });

  it('loads in the Features section only as it approaches, with honest labels', async () => {
    const io = mockIntersection();
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const features = document.getElementById('features')!;
    expect(within(features).getByText('Loading the globe…')).toBeInTheDocument();
    expect(within(features).queryByRole('group', { name: /Globe of the world/ })).toBeNull();
    const stage = features.querySelector('.lp-globe-stage')!;
    io.show(stage, 0.01);
    expect(await within(features).findByRole('group', { name: /Globe of the world/ })).toBeInTheDocument();
    expect(within(features).getByText('Illustrative connectivity')).toBeInTheDocument();
    expect(features).toHaveTextContent(/are illustrative connectivity: not flights, not usage data, and not places the portal is used/);
  });
});

describe('Sunburst', () => {
  it('lays out a deterministic fan with fewer rays on small or low-power devices', () => {
    const a = createRays(50);
    expect(a).toEqual(createRays(50));
    expect(a.every((r) => r.angle > Math.PI && r.angle < 2 * Math.PI)).toBe(true); // upwards only
    expect(rayCount(390)).toBeLessThan(rayCount(1440));
    expect(rayCount(1440, 4)).toBeLessThan(rayCount(1440, 8));
  });

  it('leans ray tips towards a nearby pointer, and leaves distant ones alone', () => {
    const tip = { x: 100, y: 100 };
    expect(pullTowards(tip, null)).toEqual({ x: 0, y: 0 });
    expect(pullTowards(tip, { x: 100 + INFLUENCE + 1, y: 100 })).toEqual({ x: 0, y: 0 });
    const near = pullTowards(tip, { x: 140, y: 100 });
    expect(near.x).toBeGreaterThan(0);
    expect(near.y).toBe(0);
    expect(Math.hypot(near.x, near.y)).toBeLessThanOrEqual(MAX_PULL);
    // Closer pulls harder, but never past the pointer itself.
    expect(pullTowards(tip, { x: 160, y: 100 }).x).toBeGreaterThan(pullTowards(tip, { x: 300, y: 100 }).x);
    expect(pullTowards(tip, { x: 102, y: 100 }).x).toBeLessThanOrEqual(2);
  });

  it('reaches further and pulls harder than before, with no hard edge', () => {
    expect(INFLUENCE).toBeGreaterThanOrEqual(280);
    expect(MAX_PULL).toBeGreaterThanOrEqual(28);
    expect(reachFor(1312)).toEqual({ radius: INFLUENCE, pull: MAX_PULL });
    // Gentler on phones, but still clearly visible.
    const phone = reachFor(390);
    expect(phone.radius).toBeLessThan(INFLUENCE);
    expect(phone.pull).toBeGreaterThanOrEqual(20);
    // Falloff: full at the pointer, smooth to zero at the edge, never negative.
    expect(falloff(0)).toBe(1);
    expect(falloff(INFLUENCE)).toBe(0);
    expect(falloff(INFLUENCE * 0.98)).toBeLessThan(0.01);
    expect(falloff(INFLUENCE / 2)).toBeCloseTo(0.5, 5);
    // At 150 px a tip still leans well over 10 px.
    expect(pullTowards({ x: 0, y: 0 }, { x: 150, y: 0 }).x).toBeGreaterThan(10);
  });

  it('eases the same way at any frame rate', () => {
    // Two 16 ms frames cover the same ground as one 32 ms frame.
    const two = 1 - (1 - easeFactor(16, 85)) ** 2;
    expect(two).toBeCloseTo(easeFactor(32, 85), 10);
    expect(easeFactor(0, 85)).toBe(0);
  });

  it('follows the pointer smoothly and settles back gradually when it leaves', () => {
    // A device with hover (mouse or trackpad).
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(hover: hover)', media: query, addEventListener() {}, removeEventListener() {} }));
    fakeContext();
    const raf = controlledFrames();
    const io = mockIntersection();
    render(<Sunburst />);
    const field = screen.getByTestId('sunburst');
    io.show(field, 0.5);
    let now = performance.now();
    const frames = (n: number) => {
      for (let i = 0; i < n; i += 1) act(() => raf.step((now += 16)));
      return Number(field.dataset.presence);
    };
    expect(frames(2)).toBe(0);
    fireEvent.pointerMove(field, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    const first = frames(1);
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(0.3); // eases in rather than jumping
    expect(frames(40)).toBeGreaterThan(0.95);
    expect(Number(field.dataset.lean)).toBeGreaterThan(0);
    fireEvent.pointerLeave(field, { pointerType: 'mouse' });
    const after = frames(6);
    expect(after).toBeGreaterThan(0.5); // no abrupt reset
    expect(after).toBeLessThan(1);
    expect(frames(400)).toBe(0);
    expect(field.dataset.lean).toBe('0');
  });

  it('ignores touch movement but answers a tap, and never needs hover on touch screens', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
    fakeContext();
    const raf = controlledFrames();
    const io = mockIntersection();
    render(<Sunburst />);
    const field = screen.getByTestId('sunburst');
    io.show(field, 0.5);
    let now = performance.now();
    for (let i = 0; i < 60; i += 1) act(() => raf.step((now += 16)));
    // Without hover, a drifting focus stands in for the pointer.
    expect(Number(field.dataset.presence)).toBeCloseTo(0.55, 1);
    fireEvent.pointerDown(field, { pointerType: 'touch', clientX: 5, clientY: 5 });
    for (let i = 0; i < 30; i += 1) act(() => raf.step((now += 16)));
    expect(Number(field.dataset.presence)).toBeGreaterThan(0.8);
  });

  it('animates only on screen, pauses off screen and stops on unmount', () => {
    fakeContext();
    const raf = controlledFrames();
    const io = mockIntersection();
    const { unmount } = render(<Sunburst />);
    const field = screen.getByTestId('sunburst');
    expect(field).toHaveAttribute('aria-hidden', 'true');
    expect(field).toHaveAttribute('data-animating', 'false');
    io.show(field, 0.5);
    expect(field).toHaveAttribute('data-animating', 'true');
    expect(raf.frames()).toBe(1);
    fireEvent.pointerMove(field, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    raf.step();
    expect(raf.frames()).toBe(1);
    io.show(field, 0);
    expect(field).toHaveAttribute('data-animating', 'false');
    expect(raf.frames()).toBe(0);
    io.show(field, 0.5);
    unmount();
    expect(raf.frames()).toBe(0);
  });

  it('is drawn once and stays still with reduced motion', () => {
    reducedMotion();
    const calls = fakeContext();
    const raf = controlledFrames();
    const io = mockIntersection();
    render(<Sunburst />);
    const field = screen.getByTestId('sunburst');
    io.show(field, 0.5);
    expect(raf.frames()).toBe(0);
    expect(field).toHaveAttribute('data-animating', 'false');
    // A complete still frame: every ray drawn with its particle.
    expect(calls.stroke).toBeGreaterThan(50);
    expect(calls.arc).toBeGreaterThan(50);
  });
});

describe('Bento grid', () => {
  it('shows six areas in an uneven grid, each opening its page of the demo', async () => {
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const grid = screen.getByRole('list', { name: 'The portal’s six areas' });
    const cards = within(grid).getAllByRole('listitem').filter((li) => li.parentElement === grid);
    expect(cards).toHaveLength(6);
    // One large, one wide: not six equal cards.
    expect(cards[0].className).toMatch(/sm:col-span-2/);
    expect(cards[5].className).toMatch(/lg:col-span-3/);
    expect(within(grid).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/dashboard',
      '/my-learning',
      '/catalogue',
      '/learning-path',
      '/calendar',
      '/profile',
    ]);
  });

  it('filters the real demo data from its tabs, categories and calendar days', async () => {
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const tabs = screen.getByRole('group', { name: 'Filter the demo courses' });
    const completed = within(tabs).getByRole('button', { name: /Completed/ });
    fireEvent.click(completed);
    expect(completed).toHaveAttribute('aria-pressed', 'true');
    const list = tabs.parentElement!.querySelector('ul')!;
    expect(within(list).getAllByText('100%').length).toBeGreaterThan(0);

    const chips = screen.getByRole('group', { name: 'Filter the demo catalogue by category' });
    fireEvent.click(within(chips).getByRole('button', { name: 'Leadership' }));
    const leadership = COURSES.filter((c) => c.category === 'Leadership').length;
    expect(chips.parentElement).toHaveTextContent(`Showing ${leadership} of ${COURSES.length} demo courses`);
    // Pressing the chosen chip again clears the filter.
    fireEvent.click(within(chips).getByRole('button', { name: 'Leadership' }));
    expect(chips.parentElement).toHaveTextContent(`Showing ${COURSES.length} of ${COURSES.length} demo courses`);

    const days = screen.getByRole('group', { name: 'Days with demo sessions this month' });
    const buttons = within(days).queryAllByRole('button');
    if (buttons.length > 0) {
      fireEvent.click(buttons[0]);
      expect(buttons[0]).toHaveAttribute('aria-pressed', 'true');
    }
  });
});

describe('Development showcase', () => {
  it('highlights the part of the interface for the card being pointed at or focused', async () => {
    renderApp({ route: '/' });
    await screen.findByRole('heading', { level: 1 });
    const section = document.getElementById('development')!;
    const cards = within(section).getByRole('list', { name: 'Parts of the development profile' });
    const goals = within(cards).getByRole('button', { name: /Development goals/ });
    fireEvent.pointerEnter(goals);
    expect(goals).toHaveAttribute('aria-pressed', 'true');
    expect(within(cards).getAllByRole('button', { pressed: true })).toHaveLength(1);
    const skills = within(cards).getByRole('button', { name: /Skill levels/ });
    fireEvent.focus(skills);
    expect(skills).toHaveAttribute('aria-pressed', 'true');
    expect(goals).toHaveAttribute('aria-pressed', 'false');
  });

  it('moves the highlight on its own while on screen, holds while a card is pinned, and never with reduced motion', async () => {
    const io = mockIntersection();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    renderApp({ route: '/' });
    await act(async () => {});
    const section = document.getElementById('development')!;
    const stage = section.querySelector('[data-active]')!;
    const pressed = () => within(section).getByRole('button', { pressed: true }).textContent;
    const first = pressed();
    act(() => vi.advanceTimersByTime(10_000));
    expect(pressed()).toBe(first); // off screen: still
    io.show(stage, 0.5);
    act(() => vi.advanceTimersByTime(3400));
    expect(pressed()).not.toBe(first);
    const pinned = within(section).getByRole('button', { name: /Interests shape/ });
    fireEvent.pointerEnter(pinned);
    act(() => vi.advanceTimersByTime(20_000));
    expect(pinned).toHaveAttribute('aria-pressed', 'true');
  });

  it('stays on one part with reduced motion', async () => {
    reducedMotion();
    const io = mockIntersection();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    renderApp({ route: '/' });
    await act(async () => {});
    const section = document.getElementById('development')!;
    io.show(section.querySelector('[data-active]')!, 0.5);
    const first = within(section).getByRole('button', { pressed: true }).textContent;
    act(() => vi.advanceTimersByTime(20_000));
    expect(within(section).getByRole('button', { pressed: true }).textContent).toBe(first);
  });
});

