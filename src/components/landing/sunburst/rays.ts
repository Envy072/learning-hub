/**
 * Geometry for the sunburst: fine rays fanning upwards from one point, each ending in a small particle.
 * Pure and deterministic (seeded), so the layout is the same on every visit and can be tested.
 */

export interface Ray {
  /** Angle in radians, measured like canvas angles (upwards is -π/2). */
  angle: number;
  /** Length as a fraction of the field's reach. */
  length: number;
  /** Particle size in CSS pixels. */
  size: number;
  /** Extra particles along the ray, as fractions of its length. */
  beads: number[];
  /** Phase for the idle sway and twinkle. */
  phase: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Small, fast, seedable PRNG (mulberry32). */
export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The fan spans the upper half, just short of the horizon on each side. */
export const FAN_START = Math.PI * 1.03;
export const FAN_END = Math.PI * 1.97;

export function createRays(count: number, seed = 7): Ray[] {
  const next = random(seed);
  return Array.from({ length: count }, (_, i) => {
    // Evenly spread with jitter, so the fan has no gaps or clumps.
    const angle = FAN_START + ((i + next()) / count) * (FAN_END - FAN_START);
    const length = 0.32 + 0.66 * next() ** 0.75;
    const beadCount = next() < 0.45 ? 1 : next() < 0.2 ? 2 : 0;
    return {
      angle,
      length,
      size: 0.9 + next() * 1.7,
      beads: Array.from({ length: beadCount }, () => 0.45 + next() * 0.45),
      phase: next() * Math.PI * 2,
    };
  });
}

/** How many rays to draw: fewer on small screens and on devices with few cores. */
export function rayCount(width: number, cores = 8): number {
  const base = width < 640 ? 110 : width < 1024 ? 170 : 240;
  return Math.round(cores <= 4 ? base * 0.6 : base);
}

/** Within this distance (CSS px), ray tips lean towards the pointer (on wide screens; see `reachFor`). */
export const INFLUENCE = 340;
/** The furthest a tip moves towards the pointer (on wide screens). */
export const MAX_PULL = 38;

/** Interaction radius and pull for a field of `width` px: full strength on desktop, gentler on phones. */
export function reachFor(width: number) {
  return {
    radius: Math.min(INFLUENCE, Math.max(170, width * 0.3)),
    pull: Math.min(MAX_PULL, Math.max(22, width * 0.03)),
  };
}

/** 1 at the pointer, easing smoothly (smoothstep) to 0 at `radius`: no hard edge where the effect stops. */
export function falloff(distance: number, radius = INFLUENCE): number {
  if (distance >= radius) return 0;
  const s = 1 - distance / radius;
  return s * s * (3 - 2 * s);
}

/**
 * How far a ray tip at `tip` leans towards the pointer: strongest close by, fading smoothly to nothing at
 * `radius`, never more than `max`, and never past the pointer itself.
 */
export function pullTowards(tip: Point, pointer: Point | null, radius = INFLUENCE, max = MAX_PULL): Point {
  if (!pointer) return { x: 0, y: 0 };
  const dx = pointer.x - tip.x;
  const dy = pointer.y - tip.y;
  const distance = Math.hypot(dx, dy);
  if (distance >= radius || distance === 0) return { x: 0, y: 0 };
  const reach = Math.min(falloff(distance, radius) * max, distance * 0.85);
  return { x: (dx / distance) * reach, y: (dy / distance) * reach };
}

/**
 * Frame-rate independent easing: the share of the remaining distance to cover in `dt` ms with a time
 * constant of `tau` ms. The same motion at 30, 60 or 120 frames per second.
 */
export function easeFactor(dt: number, tau: number): number {
  return 1 - Math.exp(-Math.max(0, dt) / tau);
}

/** The tip of a ray from `origin` with a field `reach`, including the idle sway at time `t` (ms). */
export function tipOf(ray: Ray, origin: Point, reach: number, t = 0, sway = true): Point {
  const angle = ray.angle + (sway ? Math.sin(t * 0.00035 + ray.phase) * 0.008 : 0);
  return { x: origin.x + Math.cos(angle) * ray.length * reach, y: origin.y + Math.sin(angle) * ray.length * reach };
}
