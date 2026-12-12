import { geoArea, geoContains, geoDistance, geoOrthographic, type GeoProjection } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { Feature, Geometry } from 'geojson';
import world from 'world-atlas/countries-110m.json';
import isoCodes from 'i18n-iso-countries/codes.json';

/**
 * Geography for the Landing Page globe. Country boundaries and names come from Natural Earth's 1:110m
 * admin-0 countries (public domain), as packaged by `world-atlas`. Everything here is pure, so it can be
 * tested without a canvas.
 */

export interface Country {
  id: string;
  name: string;
  /** ISO 3166-1 alpha-2 code, or null for the few entities in the dataset without one. */
  code: string | null;
  feature: Feature<Geometry, { name: string }>;
}

/** Natural Earth's ISO 3166-1 numeric codes, mapped to alpha-2 with the `i18n-iso-countries` code table. */
const NUMERIC_TO_ALPHA2 = new Map((isoCodes as string[][]).map(([alpha2, , numeric]) => [numeric, alpha2]));

/**
 * Codes for entities the dataset includes without a numeric code. Kosovo uses XK, the code the EU and
 * most international bodies use for it; N. Cyprus and Somaliland have no ISO code at all.
 */
const CODE_BY_NAME: Record<string, string> = { Kosovo: 'XK' };

/**
 * Natural Earth's short labels, written out in full. Everything else keeps the dataset's own name, so
 * disputed areas are named as the dataset names them.
 */
const FULL_NAMES: Record<string, string> = {
  'Dem. Rep. Congo': 'Democratic Republic of the Congo',
  Congo: 'Republic of the Congo',
  'Central African Rep.': 'Central African Republic',
  'Dominican Rep.': 'Dominican Republic',
  'Eq. Guinea': 'Equatorial Guinea',
  'S. Sudan': 'South Sudan',
  'W. Sahara': 'Western Sahara',
  'N. Cyprus': 'Northern Cyprus',
  'Bosnia and Herz.': 'Bosnia and Herzegovina',
  'Solomon Is.': 'Solomon Islands',
  'Falkland Is.': 'Falkland Islands',
  'Fr. S. Antarctic Lands': 'French Southern and Antarctic Lands',
  eSwatini: 'Eswatini',
  Macedonia: 'North Macedonia',
};

/** The alpha-2 code for a dataset entity: from its numeric code, or by name for the few without one. */
export function isoCode(numericId: string | number | undefined, name: string): string | null {
  if (numericId !== undefined) return NUMERIC_TO_ALPHA2.get(String(numericId).padStart(3, '0')) ?? null;
  return CODE_BY_NAME[name] ?? null;
}

/** [longitude rotation, tilt] in degrees, as d3's `projection.rotate()` takes them (without roll). */
export type Rotation = [number, number];

/** How far the globe can tilt towards either pole while dragging. */
export const TILT_LIMIT = 55;
/** Degrees per pixel of drag. */
export const DRAG_SPEED = 0.32;

let cache: Country[] | null = null;

export function loadCountries(): Country[] {
  if (cache) return cache;
  const topology = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
  const collection = feature(topology, topology.objects.countries);
  cache = collection.features
    .filter((f) => f.properties?.name)
    .map((f) => ({
      id: String(f.id ?? f.properties.name),
      name: FULL_NAMES[f.properties.name] ?? f.properties.name,
      code: isoCode(f.id, f.properties.name),
      feature: f as Feature<Geometry, { name: string }>,
    }));
  return cache;
}

const wrap = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Turns the globe by a drag of (dx, dy) pixels: across spins it, up and down tilts it within limits. */
export function rotateBy([lambda, phi]: Rotation, dx: number, dy: number, speed = DRAG_SPEED): Rotation {
  return [wrap(lambda + dx * speed), clamp(phi - dy * speed, -TILT_LIMIT, TILT_LIMIT)];
}

/** The rotation that puts a place ([longitude, latitude]) at the centre of the globe. */
export function rotationFacing([longitude, latitude]: [number, number]): Rotation {
  return [wrap(-longitude), clamp(-latitude, -TILT_LIMIT, TILT_LIMIT)];
}

/** The [longitude, latitude] at the centre of the globe for a rotation. */
export function centreOf([lambda, phi]: Rotation): [number, number] {
  return [wrap(-lambda), -phi];
}

export function makeProjection(rotation: Rotation, cx: number, cy: number, radius: number): GeoProjection {
  return geoOrthographic().scale(radius).translate([cx, cy]).rotate([rotation[0], rotation[1], 0]).clipAngle(90);
}

const areas = new WeakMap<Country, number>();
const areaOf = (country: Country) => {
  let area = areas.get(country);
  if (area === undefined) areas.set(country, (area = geoArea(country.feature)));
  return area;
};

/**
 * The country containing a geographic point, if any (oceans return null). Where the dataset's outlines
 * overlap (at 1:110m, Morocco's outline covers Western Sahara), the smaller, more specific entity wins.
 */
export function countryContaining(countries: Country[], point: [number, number]): Country | null {
  let best: Country | null = null;
  for (const country of countries) {
    if (!geoContains(country.feature, point)) continue;
    if (!best || areaOf(country) < areaOf(best)) best = country;
  }
  return best;
}

/**
 * The country under a screen point (x, y) on a globe drawn at (cx, cy) with `radius`, or null when the
 * point is off the globe or over the sea.
 */
export function countryAt(countries: Country[], rotation: Rotation, x: number, y: number, cx: number, cy: number, radius: number): Country | null {
  if (Math.hypot(x - cx, y - cy) > radius) return null;
  const point = makeProjection(rotation, cx, cy, radius).invert?.([x, y]);
  return point ? countryContaining(countries, point as [number, number]) : null;
}

/** Whether a place is on the visible side of the globe. */
export function isVisible(rotation: Rotation, place: [number, number]): boolean {
  return geoDistance(place, centreOf(rotation)) < Math.PI / 2 - 0.02;
}

export { ORIGIN, CITIES, ROUTES } from './places';
