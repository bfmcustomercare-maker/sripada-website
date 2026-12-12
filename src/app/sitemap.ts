import type { MetadataRoute } from "next";
import { celebrityChartImageUrl, CELEBRITY_CHART_IMAGE_VERSION } from "./celebrity-charts/chart-image-url";
import { celebrityDetailUrl } from "./celebrity-charts/celebrity-detail-url";
import { getPublicCelebrityProfiles, getPublicYearlyHoroscope } from "../lib/firebase-server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://sripadapanchaang.com").replace(/\/$/, "");

  const profiles = await getPublicCelebrityProfiles();
  const yearlyData = await getPublicYearlyHoroscope();
  const absoluteImageUrl = (image: string) => image.startsWith("http") ? image : `${siteUrl}${image.startsWith("/") ? "" : "/"}${image}`;
  const yearlyPages = [
    { url: siteUrl },
    ...yearlyData.signs.map((sign) => ({ url: `${siteUrl}/${yearlyData.year}-yearly-horoscope/${sign.name.toLowerCase().replaceAll(" ", "-")}` })),
  ];
  const celebrityPages = profiles.map((person) => {
    const page = `${siteUrl}${celebrityDetailUrl(person.slug)}`;
    const chart = (style: "south" | "north") => celebrityChartImageUrl({ slug: person.slug, name: person.name, positions: person.planetPositions ?? [], style });
    const savedSouth = person.chartImages?.south?.startsWith(`/actor-birth-chart/${person.slug}/kundali.svg`) && person.chartImages.south.includes(`v=${CELEBRITY_CHART_IMAGE_VERSION}`) ? person.chartImages.south : null;
    const savedNorth = person.chartImages?.north?.startsWith(`/actor-birth-chart/${person.slug}/kundali.svg`) && person.chartImages.north.includes(`v=${CELEBRITY_CHART_IMAGE_VERSION}`) ? person.chartImages.north : null;
    const portrait = person.image ? absoluteImageUrl(person.image) : null;
    return {
      url: page,
      images: [absoluteImageUrl(savedSouth || chart("south")), absoluteImageUrl(savedNorth || chart("north")), ...(portrait ? [portrait] : [])],
    };
  });
  return [...yearlyPages, ...celebrityPages];
}
