import CelebrityDetailClient from "../../actor-birth-chart/[slug]/celebrity-detail-client";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { celebrityChartImageUrl, CELEBRITY_CHART_IMAGE_VERSION } from "../../celebrity-charts/chart-image-url";
import { celebrityDetailUrl, celebritySlugFromDetailPath } from "../../celebrity-charts/celebrity-detail-url";
import { getPublicCelebrityProfiles } from "../../../lib/firebase-server";

type PageProps = { params: Promise<{ detail: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { detail: pathSlug } = await params;
  const slug = celebritySlugFromDetailPath(pathSlug);
  if (!slug) return { title: "Page not found | Sripada" };
  const person = (await getPublicCelebrityProfiles()).find((item) => item.slug === slug);
  if (!person) return { title: "Celebrity Kundali not found | Sripada" };
  const title = `${person.name} Vedic Birth Chart | Sripada`;
  const description = `Explore ${person.name}’s Vedic birth chart page, Rashi chart layout, and available birth details on Sripada Astrology Library.`;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const path = celebrityDetailUrl(person.slug);
  const savedImage = person.chartImages?.south;
  const imagePath = savedImage?.startsWith(`/actor-birth-chart/${person.slug}/kundali.svg`) && savedImage.includes(`v=${CELEBRITY_CHART_IMAGE_VERSION}`)
    ? savedImage
    : celebrityChartImageUrl({ slug: person.slug, name: person.name, positions: person.planetPositions ?? [] });
  const image = imagePath.startsWith("http") ? imagePath : siteUrl ? `${siteUrl}${imagePath}` : imagePath;
  return {
    title,
    description,
    alternates: siteUrl ? { canonical: `${siteUrl}${path}` } : undefined,
    openGraph: {
      title,
      description,
      type: "article",
      images: [{ url: image, width: 480, height: 480, alt: `${person.name} Vedic birth chart` }],
    },
  };
}

export default async function CelebrityChartDetail({ params }: PageProps) {
  const { detail: pathSlug } = await params;
  const slug = celebritySlugFromDetailPath(pathSlug);
  if (!slug) notFound();
  const person = (await getPublicCelebrityProfiles()).find((item) => item.slug === slug);
  if (!person) notFound();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const savedImage = person?.chartImages?.south;
  const imagePath = person ? (savedImage?.startsWith(`/actor-birth-chart/${person.slug}/kundali.svg`) && savedImage.includes(`v=${CELEBRITY_CHART_IMAGE_VERSION}`)
    ? savedImage
    : celebrityChartImageUrl({ slug: person.slug, name: person.name, positions: person.planetPositions ?? [] })) : null;
  const imageUrl = imagePath ? (imagePath.startsWith("http") ? imagePath : siteUrl ? `${siteUrl}${imagePath}` : imagePath) : null;
  const structuredData = person && imageUrl ? {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${person.name} Vedic Birth Chart`,
    url: siteUrl ? `${siteUrl}${celebrityDetailUrl(person.slug)}` : undefined,
    primaryImageOfPage: imageUrl,
  } : null;
  return <>
    {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />}
    <CelebrityDetailClient slug={slug} />
  </>;
}
