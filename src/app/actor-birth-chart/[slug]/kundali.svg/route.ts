import { NextResponse } from "next/server";
import { celebrities } from "../../../celebrity-charts/celebrity-data";
import { getPublicCelebrityMedia, getPublicCelebrityProfile } from "../../../../lib/firebase-server";

type RouteProps = { params: Promise<{ slug: string }> };

const signs = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const grahaLabels: Record<string, string> = { Ascendant: "Asc", Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke" };
const southCells: Array<[number, number, number]> = [
  [0, 0, 11], [1, 0, 0], [2, 0, 1], [3, 0, 2],
  [0, 1, 10], [3, 1, 3], [0, 2, 9], [3, 2, 4],
  [0, 3, 8], [1, 3, 7], [2, 3, 6], [3, 3, 5],
];
const xmlEscapes: Record<string, string> = { "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" };
const escapeXml = (value: string) => value.replace(/[<>&"']/g, (char) => xmlEscapes[char]);

export async function GET(request: Request, { params }: RouteProps) {
  const { slug } = await params;
  const query = new URL(request.url).searchParams;
  const style = query.get("style") === "north" ? "north" : "south";
  const hasExplicitChartData = query.has("p") || query.has("name");
  const storedMedia = hasExplicitChartData ? null : await getPublicCelebrityMedia(slug, style === "north" ? "kundali-north" : "kundali-south");
  const storedSvg = storedMedia?.contentType === "image/svg+xml" && storedMedia.imageBase64.length <= 1_200_000
    ? Buffer.from(storedMedia.imageBase64, "base64").toString("utf8")
    : "";
  if (storedSvg.includes("<!-- sripada-kundali-v6 -->")) {
    return new NextResponse(storedSvg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const profile = await getPublicCelebrityProfile(slug);
  // During admin import, a profile with this slug may already exist and still
  // contain an old/corrupt name. Explicit chart-generation requests must use
  // the name supplied by the importer, not that stale Firestore record.
  const requestedName = query.get("name")?.trim();
  const person = requestedName
    ? { ...(profile ?? celebrities.find((item) => item.slug === slug) ?? {}), name: requestedName, slug }
    : profile ?? celebrities.find((item) => item.slug === slug) ?? null;
  if (!person) return new NextResponse("Not found", { status: 404 });

  const rawPositions = query.get("p");
  let positions: Array<[string, number, boolean]> = profile?.planetPositions?.map(({ name, longitude, retrograde }): [string, number, boolean] => [name, longitude, retrograde]) ?? [];
  if (rawPositions && rawPositions.length < 4000) {
    try {
      const parsed: unknown = JSON.parse(rawPositions);
      if (Array.isArray(parsed)) positions = parsed
        .filter((entry): entry is [string, number, boolean?] => Array.isArray(entry) && typeof entry[0] === "string" && typeof entry[1] === "number" && Number.isFinite(entry[1]))
        .map(([name, longitude, retrograde]) => [name, longitude, retrograde === true]);
    } catch {
      positions = [];
    }
  }
  const placements = new Map<number, string[]>();
  let lagnaSign: number | null = null;
  for (const [name, longitude, retrograde] of positions) {
    const signIndex = ((Math.floor(longitude / 30) % 12) + 12) % 12;
    if (name === "Ascendant") lagnaSign = signIndex;
    const labels = placements.get(signIndex) ?? [];
    if (name !== "Ascendant") labels.push(`${grahaLabels[name] ?? name.slice(0, 2)}${retrograde ? " (R)" : ""}`);
    placements.set(signIndex, labels);
  }
  const title = `${person.name} Vedic birth chart`;
  const northCentres = [[50,25],[25,8.3],[8.3,25],[25,50],[8.3,75],[25,91.7],[50,75],[75,91.7],[91.7,75],[75,50],[91.7,25],[75,8.3]];
  const southLayout = southCells.map(([col, row, sign]) => {
    const x = 2 + col * 119;
    const y = 2 + row * 119;
    const house = lagnaSign === null ? sign + 1 : (sign - lagnaSign + 12) % 12 + 1;
    const content = placements.get(sign) ?? [];
    const hasAscendant = lagnaSign === sign;
    const ascendantLabel = hasAscendant ? `<tspan fill="#ffd400">[</tspan><tspan fill="#d32f2f">Asc</tspan><tspan fill="#ffd400">]</tspan>` : "";
    const planetLabels = content.map((label, index) => `${hasAscendant || index > 0 ? `<tspan fill="#d32f2f">, </tspan>` : ""}<tspan fill="#d32f2f">${escapeXml(label)}</tspan>`).join("");
    const chartLabels = `${ascendantLabel}${planetLabels}`;
    return `<rect x="${x}" y="${y}" width="119" height="119" fill="#fff" stroke="#4e342e" stroke-width="1"/><text x="${x + 5}" y="${y + 12}" class="house">${house}</text><text x="${x + 114}" y="${y + 12}" class="sign">${signs[sign]}</text>${hasAscendant || content.length ? `<text x="${x + 59.5}" y="${y + 65}" font-size="11" font-weight="700" text-anchor="middle">${chartLabels}</text>` : ""}`;
  }).join("");
  const southChart = `${southLayout}<rect x="121" y="121" width="238" height="238" fill="#fff" stroke="#4e342e" stroke-width="1"/><text x="240" y="245" class="center-name">${escapeXml(person.name)}</text><rect x="1" y="1" width="478" height="478" fill="none" stroke="#4e342e" stroke-width="2"/>`;
  const northHouses = northCentres.map(([x, y], houseIndex) => {
    const cx = x * 4;
    const cy = y * 4;
    const sign = lagnaSign === null ? houseIndex : (lagnaSign + houseIndex) % 12;
    const content = placements.get(sign) ?? [];
    const hasAscendant = houseIndex === 0;
    const ascendantLabel = hasAscendant ? `<tspan fill="#ffd400">[</tspan><tspan fill="#d32f2f">Asc</tspan><tspan fill="#ffd400">]</tspan>` : "";
    const planetLabels = content.map((label, index) => `${hasAscendant || index > 0 ? `<tspan fill="#d32f2f">, </tspan>` : ""}<tspan fill="#d32f2f">${escapeXml(label)}</tspan>`).join("");
    const chartLabels = `${ascendantLabel}${planetLabels}`;
    return `<text x="${cx}" y="${cy - 11}" class="north-house">${houseIndex + 1}</text><text x="${cx}" y="${cy}" class="north-sign">${signs[sign]}</text>${hasAscendant || content.length ? `<text x="${cx}" y="${cy + 12}" font-size="10" font-weight="700" text-anchor="middle">${chartLabels}</text>` : ""}`;
  }).join("");
  const northChart = `<rect x="0.75" y="0.75" width="398.5" height="398.5" fill="#fff" stroke="#4e342e" stroke-width="1.5"/><path d="M0 0L400 400M400 0L0 400M200 0L400 200L200 400L0 200Z" fill="none" stroke="#4e342e" stroke-width="1.5"/>${northHouses}`;
  const chart = style === "south" ? southChart : northChart;
  const viewBox = style === "south" ? "0 0 480 480" : "0 0 400 400";
  const width = style === "south" ? 480 : 400;
  const height = style === "south" ? 480 : 400;
  const placementDescription = positions.length ? "with calculated planetary placements" : "with birth sign labels";
  const svg = `<!-- sripada-kundali-v6 --><svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}" role="img" aria-labelledby="title desc"><title id="title">${escapeXml(title)} · ${style === "north" ? "North" : "South"} Indian style</title><desc id="desc">${escapeXml(person.name)} Rashi kundali chart image in ${style} Indian style ${placementDescription}.</desc>${chart}<style>text{font-family:Arial,Helvetica,sans-serif}.house{font-size:9px;font-weight:700;fill:#8d6e63;text-anchor:start}.sign{font-size:10px;font-weight:600;fill:#8d6e63;text-anchor:end}.center-name{font-size:14px;font-weight:700;fill:#4e342e;text-anchor:middle}.north-house{font-size:9px;font-weight:700;fill:#8d6e63;text-anchor:middle}.north-sign{font-size:10px;font-weight:600;fill:#8d6e63;text-anchor:middle}</style></svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
