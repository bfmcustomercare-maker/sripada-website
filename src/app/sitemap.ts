import type { MetadataRoute } from "next";
import { celebrityChartImageUrl, highFidelityChartImageUrl } from "./celebrity-charts/chart-image-url";
import { celebrityDetailUrl } from "./celebrity-charts/celebrity-detail-url";
import { grahas, houses, houseSlug, nakshatras } from "./learn/learn-data";
import { getPublicCelebrityProfiles, getPublicYearlyHoroscope } from "../lib/firebase-server";
import { SHOW_CELEBRITY_PORTRAITS } from "./celebrity-charts/celebrity-data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.sripada.online").replace(/\/$/, "");

  const profiles = await getPublicCelebrityProfiles();
  const yearlyData = await getPublicYearlyHoroscope();
  const absoluteImageUrl = (image: string) => image.startsWith("http") ? image : `${siteUrl}${image.startsWith("/") ? "" : "/"}${image}`;
  const yearlyPages = [
    ...yearlyData.signs.map((sign) => ({ url: `${siteUrl}/yearly-horoscope/${sign.name.toLowerCase().replaceAll(" ", "-")}?year=${yearlyData.year}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
  const learnPages = [
    { url: `${siteUrl}/learn`, changeFrequency: "monthly" as const, priority: 0.8 },
    ...grahas.map((graha) => ({ url: `${siteUrl}/learn/grahas/${graha.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    ...houses.map((_, index) => ({ url: `${siteUrl}/learn/houses/${index + 1}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...nakshatras.map((nakshatra) => ({ url: `${siteUrl}/learn/nakshatras/${nakshatra.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...grahas.flatMap((graha) => houses.map((_, index) => ({ url: `${siteUrl}/learn/grahas/${graha.slug}/${houseSlug(index)}`, changeFrequency: "monthly" as const, priority: 0.5 }))),
  ];
  const publicPages = [
    { url: siteUrl, changeFrequency: "weekly" as const, priority: 1 },
    { url: `${siteUrl}/celebrity-Kundali`, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${siteUrl}/birth-chart`, changeFrequency: "monthly" as const, priority: 0.7 },
    { url: `${siteUrl}/marriage-compatibility`, changeFrequency: "monthly" as const, priority: 0.7 },
    { url: `${siteUrl}/planet-results/sun-in-first-house`, changeFrequency: "monthly" as const, priority: 0.6 },
  ];
  const celebrityPages = profiles.filter((person) => person.birthDate && (person.planetPositions?.length ?? 0) > 0).map((person) => {
    const page = `${siteUrl}${celebrityDetailUrl(person.slug)}`;
    const chart = (style: "south" | "north") => celebrityChartImageUrl({ slug: person.slug, name: person.name, positions: person.planetPositions ?? [], style });
    const savedSouth = person.chartImageName === person.name && person.chartImages?.south ? highFidelityChartImageUrl(person.chartImages.south) : null;
    const savedNorth = person.chartImageName === person.name && person.chartImages?.north ? highFidelityChartImageUrl(person.chartImages.north) : null;
    const portrait = SHOW_CELEBRITY_PORTRAITS && person.image ? absoluteImageUrl(person.image) : null;
    return {
      url: page,
      images: [absoluteImageUrl(savedSouth || chart("south")), absoluteImageUrl(savedNorth || chart("north")), ...(portrait ? [portrait] : [])],
    };
  });
  return [...publicPages, ...learnPages, ...yearlyPages, ...celebrityPages];
}
