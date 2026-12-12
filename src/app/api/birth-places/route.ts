import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 3) return NextResponse.json([]);

  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "5");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (!response.ok) return NextResponse.json({ error: "Location search is temporarily unavailable." }, { status: 502 });
    const data = await response.json() as { results?: Array<{ name: string; admin1?: string; country?: string; latitude: number; longitude: number }> };
    const results = (data.results ?? []).map((place) => ({
      name: [place.name, place.admin1, place.country].filter((part, index, values) => part && values.indexOf(part) === index).join(", "),
      latitude: place.latitude,
      longitude: place.longitude,
    }));
    return NextResponse.json(results);
  } catch {
    return NextResponse.json({ error: "Location search is temporarily unavailable." }, { status: 502 });
  }
}
