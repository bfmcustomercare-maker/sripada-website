import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import SiteHeader from "../../site-header";
import { YearlySignGrid, YearlySignReading, yearlySigns, yearlySlug } from "../yearly-horoscope-content";
import { getPublicYearlyHoroscope } from "../../../lib/firebase-server";
import "../yearly-horoscope.css";

type PageProps = { params: Promise<{ sign: string }>; searchParams: Promise<{ year?: string }> };
export const dynamic = "force-dynamic";
const findSign = (slug: string) => yearlySigns.find((sign) => yearlySlug(sign) === slug.toLowerCase());
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.sripada.online").replace(/\/$/, "");

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { sign: slug } = await params;
  const sign = findSign(slug);
  if (!sign) return { title: "Rashi not found | Sripada" };
  const data = await getPublicYearlyHoroscope();
  const canonical = `${siteUrl}/yearly-horoscope/${yearlySlug(sign)}?year=${data.year}`;
  const title = `${sign.name} Yearly Horoscope ${data.year} | Sripada`;
  const description = `Read the ${data.year} ${sign.name} yearly horoscope and Rashi Phalalu for career, finances, family, education, and health. Explore annual predictions from Sripada.`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, type: "article", url: canonical, siteName: "Sripada", locale: "en_IN" },
    twitter: { card: "summary", title, description },
  };
}

export default async function YearlyHoroscopeSignPage({ params, searchParams }: PageProps) {
  const { sign: slug } = await params;
  const { year: requestedYear } = await searchParams;
  const sign = findSign(slug);
  if (!sign) notFound();
  const data = await getPublicYearlyHoroscope();
  if (!requestedYear) redirect(`/yearly-horoscope/${yearlySlug(sign)}?year=${data.year}`);
  if (Number(requestedYear) !== data.year) redirect(`/yearly-horoscope/${yearlySlug(sign)}?year=${data.year}`);
  const reading = data.signs.find((item) => item.id === sign.id);
  if (!reading) notFound();
  const canonical = `${siteUrl}/yearly-horoscope/${yearlySlug(sign)}?year=${data.year}`;

  return <main className="yearly-page">
    <SiteHeader />
    <div className="yearly-shell">
      <h1 className="yearly-year">{data.year}</h1>
      <YearlySignGrid selectedId={sign.id} year={data.year} />
      <YearlySignReading sign={reading} year={data.year} intro={`Explore the ${data.year} yearly horoscope for ${sign.name}, with predictions for job and business, finances, family, education, and health.`} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            "@id": `${canonical}#webpage`,
            url: canonical,
            name: `${sign.name} Yearly Horoscope ${data.year}`,
            description: `Yearly ${sign.name} Rashi horoscope and Rashi Phalalu for ${data.year}, covering career, finances, family, education, and health.`,
            inLanguage: "en-IN",
            isPartOf: { "@type": "WebSite", "@id": `${siteUrl}/#website`, url: siteUrl, name: "Sripada" },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
              { "@type": "ListItem", position: 2, name: `${sign.name} Yearly Horoscope ${data.year}`, item: canonical },
            ],
          },
        ],
      }).replace(/</g, "\\u003c") }} />
    </div>
  </main>;
}
