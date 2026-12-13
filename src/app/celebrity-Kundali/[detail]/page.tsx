import CelebrityDetailClient from "../../actor-birth-chart/[slug]/celebrity-detail-client";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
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
  const savedImage = person.chartImageVersion === 2 && person.chartImageName === person.name ? person.chartImages?.south : undefined;
  const image = savedImage && siteUrl ? `${siteUrl}/celebrity-chart-image/${person.slug}/south` : undefined;
  return {
    title,
    description,
    alternates: siteUrl ? { canonical: `${siteUrl}${path}` } : undefined,
    openGraph: {
      title,
      description,
      type: "article",
      images: image ? [{ url: image, width: 480, height: 480, alt: `${person.name} South Indian Vedic birth chart and Kundali` }] : undefined,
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
  const savedImage = person?.chartImageVersion === 2 && person?.chartImageName === person?.name ? person.chartImages?.south : undefined;
  const imageUrl = savedImage && siteUrl ? `${siteUrl}/celebrity-chart-image/${person.slug}/south` : null;
  const northImageUrl = person?.chartImageVersion === 2 && person.chartImageName === person.name && person.chartImages?.north && siteUrl
    ? `${siteUrl}/celebrity-chart-image/${person.slug}/north`
    : null;
  const structuredData = person && imageUrl ? {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${person.name} Vedic Birth Chart`,
    url: siteUrl ? `${siteUrl}${celebrityDetailUrl(person.slug)}` : undefined,
    primaryImageOfPage: {
      "@type": "ImageObject",
      contentUrl: imageUrl,
      name: `${person.name} South Indian Birth Chart`,
      caption: `${person.name} South Indian style Vedic birth chart and Kundali`,
      representativeOfPage: true,
    },
    image: northImageUrl ? [{
      "@type": "ImageObject",
      contentUrl: northImageUrl,
      name: `${person.name} North Indian Birth Kundali`,
      caption: `${person.name} North Indian style Vedic birth Kundali chart`,
    }] : undefined,
  } : null;
  return <>
    {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />}
    <CelebrityDetailClient slug={slug} initialPerson={person} initialProfiles={profiles} />
  </>;
}
