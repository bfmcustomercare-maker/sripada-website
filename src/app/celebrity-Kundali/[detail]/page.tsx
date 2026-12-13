import CelebrityDetailClient from "../../actor-birth-chart/[slug]/celebrity-detail-client";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { celebrityChartImageUrl, highFidelityChartImageUrl } from "../../celebrity-charts/chart-image-url";
import { celebrityDetailUrl, celebritySlugFromDetailPath } from "../../celebrity-charts/celebrity-detail-url";
import { getPublicCelebrityProfiles } from "../../../lib/firebase-server";

type PageProps = { params: Promise<{ detail: string }> };

// Profile changes from the admin should be reflected on public detail pages
// immediately rather than serving a stale ISR snapshot.
export const revalidate = 0;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { detail: pathSlug } = await params;
  const slug = celebritySlugFromDetailPath(pathSlug);
  if (!slug) return { title: "Page not found | Sripada" };
  const profiles = await getPublicCelebrityProfiles();
  const person = profiles.find((item) => item.slug === slug);
  if (!person) return { title: "Celebrity Kundali not found | Sripada" };
  const title = `${person.name} Kundali & Vedic Birth Chart | Sripada`;
  const description = `Explore ${person.name}’s Vedic Kundali with available birth details, Ascendant, Moon sign, nakshatra, planetary positions, and Indian-style Rashi chart views.`;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const path = celebrityDetailUrl(person.slug);
  const savedImage = person.chartImageName === person.name ? person.chartImages?.south : undefined;
  const imagePath = savedImage ? highFidelityChartImageUrl(savedImage) : celebrityChartImageUrl({ slug: person.slug, name: person.name, positions: person.planetPositions ?? [] });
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
  const profiles = await getPublicCelebrityProfiles();
  const person = profiles.find((item) => item.slug === slug);
  if (!person) notFound();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const savedImage = person?.chartImageName === person?.name ? person.chartImages?.south : undefined;
  const imagePath = person ? (savedImage ? highFidelityChartImageUrl(savedImage) : celebrityChartImageUrl({ slug: person.slug, name: person.name, positions: person.planetPositions ?? [] })) : null;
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
    <CelebrityDetailClient slug={slug} initialPerson={person} initialProfiles={profiles} />
  </>;
}
