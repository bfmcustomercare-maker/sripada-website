import type { PlanetPlacement } from "./birth-chart-calculator";

export const CELEBRITY_CHART_IMAGE_VERSION = "9";

export function highFidelityChartImageUrl(url: string) {
  return url.replace("/image/upload/f_auto,q_auto:best/", "/image/upload/");
}

export function celebrityChartImageUrl({ slug, name, positions, style = "south", version, includeData = false }: {
  slug: string;
  name: string;
  positions: PlanetPlacement[];
  style?: "south" | "north";
  version?: string | number;
  includeData?: boolean;
}) {
  const params = new URLSearchParams({ style, v: CELEBRITY_CHART_IMAGE_VERSION });
  if (version !== undefined) params.set("rev", String(version));
  if (includeData) {
    params.set("name", name);
    if (positions.length) params.set("p", JSON.stringify(positions.map(({ name: planet, longitude, retrograde }) => [planet, longitude, retrograde])));
  }
  return `/actor-birth-chart/${slug}/kundali.svg?${params.toString()}`;
}
