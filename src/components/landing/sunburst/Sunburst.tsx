import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion, useInView, usePageVisible } from '../motion';
import { useLandingThemeValue } from '../themeContext';
import { createRays, easeFactor, falloff, pullTowards, rayCount, reachFor, tipOf, type Point, type Ray } from './rays';

/**
 * A field of fine rays rising from one point, each ending in a particle, over a warm-to-violet glow.
 *
 * The pointer bends the field: ray tips within a wide radius lean towards it, nearby particles drift,
 * brighten and grow a little, a soft wave runs through the closest rays, and the light at the base shifts
 * towards it. A faint tint follows the pointer (in the light theme, wide and colour-only, never a spot of
 * white), so it is the movement, not a glow, that gives the pointer away. The pointer position, its strength ("presence") and every
 * tip are eased with frame-rate independent smoothing, so the field follows fluidly and settles back
 * gradually when the pointer leaves. On screens without hover, a slow drifting focus stands in for the
 * pointer, and a tap draws the field towards the finger for a moment.
 *
 * It animates only on screen, in a visible tab and without reduced motion; otherwise it is drawn once,
 * complete and still. Animation state lives in refs, so React never renders per frame. Decorative: hidden
 * from assistive technology.
 */

// Ray colours, from the base of the fan outwards (the palette's ribbon and pre-dawn colours). The light
// theme runs from indigo and violet at the source through pink and coral to orange and amber at the tips.
const RAY_STOPS = {
  light: ['#441fe2', '#c748d6', '#f85cb7', '#f85963', '#f98a02', '#faad55'],
  dark: ['#c495fb', '#f85cb7', '#faad55', '#f98a02'],
};

/** Light theme: three layers of rays (bright, medium, faint), chosen from each ray's particle size. */
const LIGHT_TIERS = [
  { alpha: 0.7, width: 1.05 },
  { alpha: 0.46, width: 0.8 },
  { alpha: 0.26, width: 0.6 },
];
const tierOf = (ray: Ray) => (ray.size > 2.05 ? 0 : ray.size > 1.4 ? 1 : 2);

// Smoothing time constants (ms): the pointer is followed closely, tips a touch more softly, and the
// effect fades in quickly but settles back slowly when the pointer leaves.
const FOLLOW_MS = 55;
const TIP_MS = 85;
const PRESENCE_IN_MS = 160;
const PRESENCE_OUT_MS = 700;
const TAP_HOLD_MS = 1500;

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Colour at `t` (0 = base, 1 = outer edge) along the stops. */
function mix(stops: string[], t: number) {
  const scaled = Math.min(0.999, Math.max(0, t)) * (stops.length - 1);
  const i = Math.floor(scaled);
  const f = scaled - i;
  const a = hexToRgb(stops[i]);
  const b = hexToRgb(stops[i + 1]);
  return a.map((v, k) => Math.round(v + (b[k] - v) * f));
}

/** Whether this device points with hover (a mouse or trackpad) rather than only touch. */
const canHover = () => typeof window.matchMedia !== 'function' || window.matchMedia('(hover: hover)').matches;

export function Sunburst({ className }: { className?: string }) {
  const theme = useLandingThemeValue();
  const [reduced] = useState(prefersReducedMotion);
  const pageVisible = usePageVisible();
  const [setField, onScreen] = useInView<HTMLDivElement>({ threshold: 0.05 });
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rays = useRef<Ray[]>([]);
  const offsets = useRef<Point[]>([]);
  const size = useRef({ width: 0, height: 0, dpr: 1 });
  // Where the pointer is (target), where the field follows it (eased), and how strongly it acts.
  const target = useRef<Point | null>(null);
  const smoothed = useRef<Point | null>(null);
  const presence = useRef(0);
  const presenceTarget = useRef(0);
  const tapUntil = useRef(0);
  const active = onScreen && pageVisible && !reduced;

  useEffect(() => {
    const field = fieldRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    if (!field || !canvas) return;
    const stops = RAY_STOPS[theme];
    const light = theme === 'light';
    const hoverDevice = canHover();
    let lastPresence = '';
    let lastLean = '';

    /** Advances the pointer, its presence and (on touch screens) the drifting focus by `dt` ms. */
    const step = (now: number, dt: number) => {
      const { width, height } = size.current;
      if (!hoverDevice && now > tapUntil.current) {
        // No hover: a slow focus drifts across the field, so the interaction shows without a pointer.
        target.current = {
          x: width * (0.5 + 0.32 * Math.sin(now * 0.00021)),
          y: height * (0.42 + 0.18 * Math.sin(now * 0.00033 + 1.3)),
        };
        presenceTarget.current = 0.55;
      }
      const goal = target.current;
      if (goal) {
        const s = smoothed.current;
        if (!s) smoothed.current = { ...goal };
        else {
          const k = easeFactor(dt, FOLLOW_MS);
          s.x += (goal.x - s.x) * k;
          s.y += (goal.y - s.y) * k;
        }
      }
      const rising = presenceTarget.current > presence.current;
      presence.current += (presenceTarget.current - presence.current) * easeFactor(dt, rising ? PRESENCE_IN_MS : PRESENCE_OUT_MS);
      if (presence.current < 0.002 && presenceTarget.current === 0) presence.current = 0;
    };

    const draw = (t: number, animate: boolean, dt: number) => {
      if (!ctx) return;
      const { width, height, dpr } = size.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const origin = { x: width / 2, y: height + 6 };
      const reach = Math.min(width * 0.62, height * 1.05);
      const { radius, pull } = reachFor(width);
      const p = animate ? presence.current : 0;
      const focus = p > 0 ? smoothed.current : null;
      const tipEase = animate ? easeFactor(dt, TIP_MS) : 1;
      // The light at the base leans a little towards the pointer.
      const shift = focus ? (focus.x - origin.x) * 0.08 * p : 0;

      if (light) {
        // A broad, soft illumination rising from the source, beneath the rays.
        const wash = ctx.createRadialGradient(origin.x + shift, origin.y, 0, origin.x + shift, origin.y, reach * 0.95);
        wash.addColorStop(0, 'rgba(199, 72, 214, 0.34)');
        wash.addColorStop(0.35, 'rgba(248, 92, 183, 0.2)');
        wash.addColorStop(0.7, 'rgba(249, 138, 2, 0.08)');
        wash.addColorStop(1, 'rgba(250, 173, 85, 0)');
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, width, height);
      }
      if (focus && light) {
        // Light theme: no spot of light under the pointer, only a faint, wide warmth in the field's own
        // colours, so the rays' movement shows where the pointer is rather than a glow.
        const glow = ctx.createRadialGradient(focus.x, focus.y, 0, focus.x, focus.y, radius);
        glow.addColorStop(0, `rgba(246, 131, 156, ${0.09 * p})`);
        glow.addColorStop(0.5, `rgba(250, 173, 85, ${0.045 * p})`);
        glow.addColorStop(1, 'rgba(250, 173, 85, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      } else if (focus) {
        const glow = ctx.createRadialGradient(focus.x, focus.y, 0, focus.x, focus.y, radius * 0.45);
        glow.addColorStop(0, `rgba(248, 92, 183, ${0.16 * p})`);
        glow.addColorStop(1, 'rgba(255, 236, 200, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      // Light theme: one radial gradient from the source colours every ray and particle by its distance.
      const sweep = light ? ctx.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, reach) : null;
      if (sweep) stops.forEach((stop, i) => sweep.addColorStop(i / (stops.length - 1), stop));

      ctx.lineCap = 'round';
      let maxLean = 0;
      rays.current.forEach((ray, i) => {
        const tip = tipOf(ray, origin, reach, t, animate);
        // Where this tip wants to be: leaning towards the pointer, plus a soft wave across the nearest rays.
        let goalX = 0;
        let goalY = 0;
        let near = 0;
        if (focus) {
          const lean = pullTowards(tip, focus, radius, pull);
          const distance = Math.hypot(focus.x - tip.x, focus.y - tip.y);
          near = falloff(distance, radius) * p;
          const wave = Math.sin(distance * 0.035 - t * 0.006) * 5 * near;
          goalX = lean.x * p - Math.sin(ray.angle) * wave;
          goalY = lean.y * p + Math.cos(ray.angle) * wave;
        }
        const offset = offsets.current[i];
        offset.x += (goalX - offset.x) * tipEase;
        offset.y += (goalY - offset.y) * tipEase;
        maxLean = Math.max(maxLean, Math.hypot(offset.x, offset.y));
        const end = { x: tip.x + offset.x, y: tip.y + offset.y };

        // Dark theme: each ray keeps its own colour, exactly as before.
        let colour = '';
        if (sweep) {
          const tier = LIGHT_TIERS[tierOf(ray)];
          ctx.globalAlpha = Math.min(1, tier.alpha + near * 0.25);
          ctx.strokeStyle = sweep;
          ctx.lineWidth = tier.width;
        } else {
          const outward = Math.abs(Math.cos(ray.angle)) * 0.55 + ray.length * 0.45;
          const [r, g, b] = mix(stops, outward);
          colour = `${r}, ${g}, ${b}`;
          ctx.strokeStyle = `rgba(${colour}, 0.32)`;
          ctx.lineWidth = 0.7;
        }
        // The ray bends towards its displaced tip.
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.quadraticCurveTo((origin.x + tip.x) / 2 + offset.x * 0.5, (origin.y + tip.y) / 2 + offset.y * 0.5, end.x, end.y);
        ctx.stroke();

        // Particles: brighter and a little larger near the pointer.
        const twinkle = animate ? 0.78 + Math.sin(t * 0.0012 + ray.phase) * 0.18 : 0.88;
        const glowUp = 1 + near * 0.7;
        if (sweep) {
          ctx.globalAlpha = Math.min(1, 0.72 + twinkle * 0.3 + near * 0.2);
          ctx.fillStyle = sweep;
        } else {
          ctx.fillStyle = `rgba(${colour}, ${Math.min(1, twinkle + near * 0.25)})`;
        }
        const scale = light ? 1.2 : 1;
        ctx.beginPath();
        ctx.arc(end.x, end.y, ray.size * scale * glowUp, 0, Math.PI * 2);
        ctx.fill();
        for (const bead of ray.beads) {
          // Beads ride the bent ray and drift a little further towards the pointer on their own.
          const base = { x: origin.x + (end.x - origin.x) * bead, y: origin.y + (end.y - origin.y) * bead };
          const drift = focus ? pullTowards(base, focus, radius * 0.7, pull * 0.6) : { x: 0, y: 0 };
          ctx.beginPath();
          ctx.arc(base.x + drift.x * p, base.y + drift.y * p, ray.size * 0.6 * scale * glowUp, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;

      if (light) {
        // The source itself: a bright core where the rays meet, small and tinted lilac and pink rather than
        // a wash of white, so the rays stay visible right down to it.
        const core = ctx.createRadialGradient(origin.x + shift * 0.5, origin.y, 0, origin.x + shift * 0.5, origin.y, reach * 0.22);
        core.addColorStop(0, 'rgba(255, 242, 250, 0.82)');
        core.addColorStop(0.3, 'rgba(232, 184, 246, 0.48)');
        core.addColorStop(0.65, 'rgba(248, 92, 183, 0.15)');
        core.addColorStop(1, 'rgba(248, 92, 183, 0)');
        ctx.fillStyle = core;
        ctx.fillRect(0, 0, width, height);
      }

      // Exposed for browser checks of the interaction's strength and settling; written only on change.
      const presenceText = p.toFixed(2);
      if (presenceText !== lastPresence) field.dataset.presence = lastPresence = presenceText;
      const leanText = String(Math.round(maxLean));
      if (leanText !== lastLean) field.dataset.lean = lastLean = leanText;
    };

    const layout = () => {
      const rect = field.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size.current = { width: rect.width, height: rect.height, dpr };
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      const count = rayCount(rect.width, navigator.hardwareConcurrency || 8);
      if (rays.current.length !== count) {
        rays.current = createRays(count);
        offsets.current = rays.current.map(() => ({ x: 0, y: 0 }));
      }
      draw(performance.now(), false, 0);
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(field);

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(0, now - last));
      last = now;
      step(now, dt);
      draw(now, true, dt);
      frame = requestAnimationFrame(tick);
    };
    if (active) frame = requestAnimationFrame(tick);
    field.dataset.animating = active ? 'true' : 'false';
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [active, theme]);

  const local = (event: React.PointerEvent<HTMLDivElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;
    target.current = local(event);
    presenceTarget.current = 1;
  };
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'touch') return;
    // A tap draws the field towards the finger for a moment; scrolling is never blocked.
    target.current = local(event);
    presenceTarget.current = 1;
    tapUntil.current = performance.now() + TAP_HOLD_MS;
  };
  const onPointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;
    // The pointer's last position is kept, so the field settles back from where it was rather than jumping.
    presenceTarget.current = 0;
  };

  return (
    <div
      ref={(el) => {
        fieldRef.current = el;
        setField(el);
      }}
      data-testid="sunburst"
      aria-hidden="true"
      className={`lp-sunburst relative overflow-hidden ${className ?? ''}`}
      onPointerMove={reduced ? undefined : onPointerMove}
      onPointerDown={reduced ? undefined : onPointerDown}
      onPointerLeave={reduced ? undefined : onPointerLeave}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
