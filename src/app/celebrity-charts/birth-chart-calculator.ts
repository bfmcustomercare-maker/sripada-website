export type PlanetPlacement = {
  name: string;
  longitude: number;
  rashi: string;
  nakshatra: string;
  pada: number;
  retrograde: boolean;
  degree: string;
};

export type BirthChartSummary = {
  latitude: number;
  longitude: number;
  rashi: string;
  birthNakshatra: string;
  ascendant: string;
  planetPositions: PlanetPlacement[];
};

const rashis = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const nakshatras = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
  "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Moola", "Purvashadha", "Uttarashadha", "Shravana", "Dhanishtha", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];
const grahas = [
  ["Sun", 0], ["Moon", 1], ["Mars", 4], ["Mercury", 2], ["Jupiter", 5],
  ["Venus", 3], ["Saturn", 6], ["Rahu", 10],
] as const;

type SwephWasm = WebAssembly.Exports & {
  memory: WebAssembly.Memory;
  malloc(size: number): number;
  free(pointer: number): void;
  swe_julday(year: number, month: number, day: number, hour: number, gregorian: number): number;
  swe_set_sid_mode(mode: number, epoch: number, ayanamsa: number): void;
  swe_calc_ut(julianDay: number, body: number, flags: number, result: number, error: number): number;
  swe_houses(julianDay: number, latitude: number, longitude: number, system: number, cusps: number, ascmc: number): number;
  swe_get_ayanamsa_ut(julianDay: number): number;
};

let swephPromise: Promise<SwephWasm> | undefined;

async function loadSweph(): Promise<SwephWasm> {
  if (!swephPromise) {
    swephPromise = fetch("/astro/sweph.wasm")
      .then((response) => {
        if (!response.ok) throw new Error("Could not load the chart calculation engine.");
        return response.arrayBuffer();
      })
      .then((bytes) => WebAssembly.instantiate(bytes, {}))
      .then(({ instance }) => instance.exports as SwephWasm)
      .catch((error) => {
        swephPromise = undefined;
        throw error;
      });
  }
  return swephPromise;
}

export function preloadBirthChartEngine(): Promise<void> {
  return loadSweph().then(() => undefined);
}

function normalize(value: number) {
  return ((value % 360) + 360) % 360;
}

function toPlacement(name: string, longitude: number, retrograde: boolean): PlanetPlacement {
  const normalized = normalize(longitude);
  const rashiIndex = Math.floor(normalized / 30);
  const nakshatraIndex = Math.floor(normalized / (360 / 27));
  const withinNakshatra = normalized - nakshatraIndex * (360 / 27);
  const degree = normalized - rashiIndex * 30;
  const wholeDegrees = Math.floor(degree);
  const wholeMinutes = Math.floor((degree - wholeDegrees) * 60);
  const wholeSeconds = Math.floor((((degree - wholeDegrees) * 60) - wholeMinutes) * 60);
  return {
    name,
    longitude: normalized,
    rashi: rashis[rashiIndex],
    nakshatra: nakshatras[nakshatraIndex],
    pada: Math.floor(withinNakshatra / (360 / 108)) + 1,
    retrograde,
    degree: `${wholeDegrees}°${String(wholeMinutes).padStart(2, "0")}′${String(wholeSeconds).padStart(2, "0")}″`,
  };
}

export type BirthPlaceSuggestion = { name: string; latitude: number; longitude: number };

export async function searchBirthPlaces(place: string): Promise<BirthPlaceSuggestion[]> {
  const query = place.trim();
  if (query.length < 3) return [];
  const response = await fetch(`/api/birth-places?q=${encodeURIComponent(query)}`);
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? "Could not look up that birthplace. Check the place name and try again.");
  }
  return await response.json() as BirthPlaceSuggestion[];
}

export async function geocodeBirthPlace(place: string): Promise<{ latitude: number; longitude: number }> {
  if (!place.trim()) throw new Error("Enter a place of birth first.");
  const match = (await searchBirthPlaces(place))[0];
  if (!match) throw new Error("Birthplace not found. Add a city and country, then save again.");
  return { latitude: match.latitude, longitude: match.longitude };
}

export async function calculateBirthChart(date: string, time: string, coordinates: { latitude: number; longitude: number }): Promise<BirthChartSummary> {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  if (!year || !month || !day || !Number.isFinite(hour) || !Number.isFinite(minute)) {
    throw new Error("Enter a valid date and time of birth.");
  }

  // Match the Flutter birth-chart page: IST for Indian coordinates, longitude-based offset elsewhere.
  const inIndia = coordinates.longitude >= 68 && coordinates.longitude <= 97.5 && coordinates.latitude >= 6 && coordinates.latitude <= 37;
  const offsetHours = inIndia ? 5.5 : coordinates.longitude / 15;
  const utcMillis = Date.UTC(year, month - 1, day, hour, minute) - offsetHours * 60 * 60 * 1000;
  const utc = new Date(utcMillis);
  const wasm = await loadSweph();
  wasm.swe_set_sid_mode(1, 0, 0); // SE_SIDM_LAHIRI, SE_SIDBIT_NONE
  const julianDay = wasm.swe_julday(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate(), utc.getUTCHours() + utc.getUTCMinutes() / 60 + utc.getUTCSeconds() / 3600, 1);
  const ayanamsa = wasm.swe_get_ayanamsa_ut(julianDay);
  const positions: PlanetPlacement[] = [];

  for (const [name, body] of grahas) {
    const output = wasm.malloc(6 * Float64Array.BYTES_PER_ELEMENT);
    const error = wasm.malloc(256);
    try {
      // Keep the Flutter calculator's geocentric, sidereal, speed setup; use Moshier so the
      // browser WASM can calculate without filesystem access to Swiss Ephemeris data files.
      const flags = 4 | (64 * 1024) | 256; // SEFLG_MOSEPH | SEFLG_SIDEREAL | SEFLG_SPEED
      const resultFlags = wasm.swe_calc_ut(julianDay, body, flags, output, error);
      if (resultFlags < 0) throw new Error("The ephemeris could not calculate this birth date.");
      const coords = new Float64Array(wasm.memory.buffer, output, 6);
      const longitude = normalize(coords[0]);
      const retrograde = name === "Rahu" || (name !== "Sun" && name !== "Moon" && coords[3] < 0);
      positions.push(toPlacement(name, longitude, retrograde));
      if (name === "Rahu") positions.push(toPlacement("Ketu", longitude + 180, true));
    } finally {
      wasm.free(output);
      wasm.free(error);
    }
  }

  const cusps = wasm.malloc(13 * Float64Array.BYTES_PER_ELEMENT);
  const ascmc = wasm.malloc(10 * Float64Array.BYTES_PER_ELEMENT);
  let ascendantLongitude: number;
  try {
    if (wasm.swe_houses(julianDay, coordinates.latitude, coordinates.longitude, 80, cusps, ascmc) < 0) {
      throw new Error("The ascendant could not be calculated for this birthplace.");
    }
    ascendantLongitude = normalize(new Float64Array(wasm.memory.buffer, ascmc, 10)[0] - ayanamsa);
  } finally {
    wasm.free(cusps);
    wasm.free(ascmc);
  }

  const moon = positions.find((position) => position.name === "Moon");
  if (!moon) throw new Error("Moon position is missing from the calculated chart.");
  const lagna = toPlacement("Ascendant", ascendantLongitude, false);
  return {
    ...coordinates,
    rashi: moon.rashi,
    birthNakshatra: moon.nakshatra,
    ascendant: lagna.rashi,
    planetPositions: [lagna, ...positions],
  };
}
