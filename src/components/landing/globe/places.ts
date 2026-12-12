/**
 * The globe's illustrative connectivity network: real city coordinates ([longitude, latitude], to two
 * decimal places) joined by great-circle routes. The network only suggests learning that reaches across
 * regions. It is not flight data, not usage data, and does not mean the portal has users in these places.
 */

export interface City {
  name: string;
  /** ISO 3166-1 alpha-2 code of the country the city is in, to highlight its routes with that country. */
  country: string;
  coordinates: [number, number];
  /** Hubs get a larger node and, while animated, a gentle pulse. */
  hub?: boolean;
}

/** The demo employee's office (from the demo profile): where Home turns the globe to. */
export const ORIGIN = { name: 'Manchester', coordinates: [-2.24, 53.48] as [number, number] };

export const CITIES = {
  // Europe
  manchester: { name: 'Manchester', country: 'GB', coordinates: [-2.24, 53.48] },
  london: { name: 'London', country: 'GB', coordinates: [-0.13, 51.51], hub: true },
  paris: { name: 'Paris', country: 'FR', coordinates: [2.35, 48.86] },
  amsterdam: { name: 'Amsterdam', country: 'NL', coordinates: [4.9, 52.37] },
  berlin: { name: 'Berlin', country: 'DE', coordinates: [13.4, 52.52] },
  madrid: { name: 'Madrid', country: 'ES', coordinates: [-3.7, 40.42] },
  lisbon: { name: 'Lisbon', country: 'PT', coordinates: [-9.14, 38.72] },
  rome: { name: 'Rome', country: 'IT', coordinates: [12.5, 41.9] },
  stockholm: { name: 'Stockholm', country: 'SE', coordinates: [18.07, 59.33] },
  warsaw: { name: 'Warsaw', country: 'PL', coordinates: [21.01, 52.23] },
  istanbul: { name: 'Istanbul', country: 'TR', coordinates: [28.98, 41.01] },
  // Africa
  cairo: { name: 'Cairo', country: 'EG', coordinates: [31.24, 30.04] },
  casablanca: { name: 'Casablanca', country: 'MA', coordinates: [-7.59, 33.57] },
  dakar: { name: 'Dakar', country: 'SN', coordinates: [-17.47, 14.72] },
  accra: { name: 'Accra', country: 'GH', coordinates: [-0.19, 5.6] },
  lagos: { name: 'Lagos', country: 'NG', coordinates: [3.38, 6.52], hub: true },
  khartoum: { name: 'Khartoum', country: 'SD', coordinates: [32.53, 15.5] },
  addisAbaba: { name: 'Addis Ababa', country: 'ET', coordinates: [38.76, 9.03] },
  nairobi: { name: 'Nairobi', country: 'KE', coordinates: [36.82, -1.29], hub: true },
  johannesburg: { name: 'Johannesburg', country: 'ZA', coordinates: [28.05, -26.2] },
  // Middle East
  amman: { name: 'Amman', country: 'JO', coordinates: [35.93, 31.95] },
  riyadh: { name: 'Riyadh', country: 'SA', coordinates: [46.68, 24.71] },
  doha: { name: 'Doha', country: 'QA', coordinates: [51.53, 25.29] },
  dubai: { name: 'Dubai', country: 'AE', coordinates: [55.27, 25.2], hub: true },
  // Asia
  karachi: { name: 'Karachi', country: 'PK', coordinates: [67.01, 24.86] },
  almaty: { name: 'Almaty', country: 'KZ', coordinates: [76.89, 43.24] },
  delhi: { name: 'Delhi', country: 'IN', coordinates: [77.21, 28.61] },
  mumbai: { name: 'Mumbai', country: 'IN', coordinates: [72.88, 19.08] },
  bangkok: { name: 'Bangkok', country: 'TH', coordinates: [100.5, 13.76] },
  singapore: { name: 'Singapore', country: 'SG', coordinates: [103.82, 1.35], hub: true },
  jakarta: { name: 'Jakarta', country: 'ID', coordinates: [106.85, -6.21] },
  hongKong: { name: 'Hong Kong', country: 'HK', coordinates: [114.17, 22.32] },
  manila: { name: 'Manila', country: 'PH', coordinates: [120.98, 14.6] },
  shanghai: { name: 'Shanghai', country: 'CN', coordinates: [121.47, 31.23] },
  seoul: { name: 'Seoul', country: 'KR', coordinates: [126.98, 37.57] },
  tokyo: { name: 'Tokyo', country: 'JP', coordinates: [139.69, 35.68], hub: true },
  // Oceania
  perth: { name: 'Perth', country: 'AU', coordinates: [115.86, -31.95] },
  melbourne: { name: 'Melbourne', country: 'AU', coordinates: [144.96, -37.81] },
  sydney: { name: 'Sydney', country: 'AU', coordinates: [151.21, -33.87], hub: true },
  auckland: { name: 'Auckland', country: 'NZ', coordinates: [174.76, -36.85] },
  // North America
  vancouver: { name: 'Vancouver', country: 'CA', coordinates: [-123.12, 49.28] },
  sanFrancisco: { name: 'San Francisco', country: 'US', coordinates: [-122.42, 37.77] },
  losAngeles: { name: 'Los Angeles', country: 'US', coordinates: [-118.24, 34.05] },
  chicago: { name: 'Chicago', country: 'US', coordinates: [-87.63, 41.88] },
  toronto: { name: 'Toronto', country: 'CA', coordinates: [-79.38, 43.65] },
  newYork: { name: 'New York', country: 'US', coordinates: [-74.01, 40.71], hub: true },
  miami: { name: 'Miami', country: 'US', coordinates: [-80.19, 25.76] },
  mexicoCity: { name: 'Mexico City', country: 'MX', coordinates: [-99.13, 19.43] },
  // South America
  bogota: { name: 'Bogotá', country: 'CO', coordinates: [-74.07, 4.71] },
  lima: { name: 'Lima', country: 'PE', coordinates: [-77.04, -12.05] },
  santiago: { name: 'Santiago', country: 'CL', coordinates: [-70.67, -33.45] },
  buenosAires: { name: 'Buenos Aires', country: 'AR', coordinates: [-58.38, -34.6] },
  saoPaulo: { name: 'São Paulo', country: 'BR', coordinates: [-46.63, -23.55], hub: true },
} satisfies Record<string, City>;

export type CityKey = keyof typeof CITIES;

/**
 * Routes, as [from, to, tier]. Tier 1 routes are the prominent, mostly long-haul ones; tier 2 are the
 * quieter regional links beneath them. Many hubs, uneven directions and a mix of short, medium and long
 * distances, so the network reads as a web rather than a star.
 */
export const ROUTES: Array<[CityKey, CityKey, 1 | 2]> = [
  // Long-haul, prominent
  ['london', 'newYork', 1],
  ['london', 'dubai', 1],
  ['dubai', 'singapore', 1],
  ['singapore', 'sydney', 1],
  ['newYork', 'saoPaulo', 1],
  ['paris', 'lagos', 1],
  ['tokyo', 'sanFrancisco', 1],
  ['mumbai', 'nairobi', 1],
  ['hongKong', 'london', 1],
  ['johannesburg', 'dubai', 1],
  ['madrid', 'buenosAires', 1],
  ['sydney', 'losAngeles', 1],
  ['saoPaulo', 'johannesburg', 1],
  ['manchester', 'chicago', 1],
  // Europe
  ['manchester', 'amsterdam', 2],
  ['london', 'paris', 2],
  ['paris', 'berlin', 2],
  ['berlin', 'warsaw', 2],
  ['amsterdam', 'stockholm', 2],
  ['warsaw', 'istanbul', 2],
  ['madrid', 'casablanca', 2],
  ['rome', 'cairo', 2],
  ['lisbon', 'dakar', 2],
  ['stockholm', 'toronto', 2],
  // Africa and the Middle East
  ['cairo', 'khartoum', 2],
  ['khartoum', 'addisAbaba', 2],
  ['addisAbaba', 'nairobi', 2],
  ['nairobi', 'johannesburg', 2],
  ['lagos', 'accra', 2],
  ['accra', 'dakar', 2],
  ['lagos', 'johannesburg', 2],
  ['istanbul', 'amman', 2],
  ['amman', 'riyadh', 2],
  ['riyadh', 'cairo', 2],
  ['doha', 'nairobi', 2],
  ['doha', 'mumbai', 2],
  // Asia and Oceania
  ['istanbul', 'almaty', 2],
  ['almaty', 'delhi', 2],
  ['dubai', 'karachi', 2],
  ['karachi', 'delhi', 2],
  ['delhi', 'bangkok', 2],
  ['bangkok', 'hongKong', 2],
  ['hongKong', 'manila', 2],
  ['shanghai', 'seoul', 2],
  ['seoul', 'tokyo', 2],
  ['shanghai', 'singapore', 2],
  ['singapore', 'jakarta', 2],
  ['jakarta', 'perth', 2],
  ['perth', 'melbourne', 2],
  ['sydney', 'auckland', 2],
  ['tokyo', 'sydney', 2],
  // The Americas
  ['vancouver', 'tokyo', 2],
  ['sanFrancisco', 'chicago', 2],
  ['chicago', 'newYork', 2],
  ['toronto', 'vancouver', 2],
  ['newYork', 'miami', 2],
  ['miami', 'bogota', 2],
  ['bogota', 'lima', 2],
  ['lima', 'santiago', 2],
  ['santiago', 'buenosAires', 2],
  ['buenosAires', 'saoPaulo', 2],
  ['losAngeles', 'mexicoCity', 2],
  ['mexicoCity', 'bogota', 2],
];
