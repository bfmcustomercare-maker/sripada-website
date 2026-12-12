import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LearnShell, { LearnBreadcrumbs } from "../learn-shell";
import { LearnDescription } from "../learn-descriptions";
import { learnDescriptionKey } from "../learn-description-repository";
import { grahas, houses, houseName, houseSlug, nakshatras, rashis } from "../learn-data";

type PageProps = { params: Promise<{ slug: string[] }> };

function getTopic(slug: string[]) {
  if (slug[0] === "grahas" && slug.length >= 2) {
    const graha = grahas.find((item) => item.slug === slug[1]);
    if (!graha) return null;
    if (slug.length === 2) return { kind: "graha" as const, graha };
    const houseIndex = houses.findIndex((_, index) => houseSlug(index) === slug[2]);
    if (houseIndex < 0) return null;
    if (slug.length === 3) return { kind: "placement" as const, graha, houseIndex };
    if (slug.length === 4) {
      const rashi = rashis.find((item) => item.slug === slug[3]);
      if (rashi) return { kind: "combination" as const, graha, houseIndex, rashi };
    }
    return null;
  }
  if (slug[0] === "houses" && slug.length === 2) {
    const houseIndex = Number(slug[1]) - 1;
    if (Number.isInteger(houseIndex) && houseIndex >= 0 && houseIndex < houses.length) return { kind: "house" as const, houseIndex };
  }
  if (slug[0] === "nakshatras" && slug.length === 2) {
    const nakshatra = nakshatras.find((item) => item.slug === slug[1]);
    if (nakshatra) return { kind: "nakshatra" as const, nakshatra };
  }
  return null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const topic = getTopic(slug);
  if (!topic) return { title: "Topic not found | Sripada Learn" };
  let title = "";
  if (topic.kind === "graha") title = `${topic.graha.name} in Vedic Astrology`;
  if (topic.kind === "placement") title = `${topic.graha.name} in the ${houseName(topic.houseIndex)}`;
  if (topic.kind === "combination") title = `${topic.graha.name} in the ${houseName(topic.houseIndex)} in ${topic.rashi.name}`;
  if (topic.kind === "house") title = `The ${houseName(topic.houseIndex)} in Vedic Astrology`;
  if (topic.kind === "nakshatra") title = `${topic.nakshatra.name} Nakshatra`;
  return { title: `${title} | Sripada Learn`, description: `Explore the ${title.toLowerCase()} guide in the Sripada Vedic astrology learning center.` };
}

export default async function LearnTopicPage({ params }: PageProps) {
  const { slug } = await params;
  const topic = getTopic(slug);
  if (!topic) notFound();
  const path = `/learn/${slug.join("/")}`;

  if (topic.kind === "graha") {
    return <LearnShell activePath={path}>
      <LearnBreadcrumbs items={[{ label: "Grahas", href: "/learn#grahas" }, { label: topic.graha.name }]} />
      <div className="learn-article-hero"><span className="learn-eyebrow">GRAHA GUIDE</span><h1>{topic.graha.name} in Vedic Astrology</h1><LearnDescription descriptionKey={learnDescriptionKey.graha(topic.graha.slug)} fallback={`${topic.graha.name} description`} /></div>
      <section className="learn-article-section">
        <div className="learn-section-heading"><div><span>CHOOSE A HOUSE</span><h2>{topic.graha.name} through the twelve houses</h2></div><p>Each house guide links to all twelve rashis.</p></div>
        <div className="learn-house-grid">{houses.map((house, index) => <Link href={`/learn/grahas/${topic.graha.slug}/${houseSlug(index)}`} key={house}><span>{String(index + 1).padStart(2, "0")}</span><b>{topic.graha.name} in the {house}</b><i>→</i></Link>)}</div>
      </section>
    </LearnShell>;
  }

  if (topic.kind === "placement") {
    return <LearnShell activePath={path}>
      <LearnBreadcrumbs items={[{ label: "Grahas", href: "/learn#grahas" }, { label: topic.graha.name, href: `/learn/grahas/${topic.graha.slug}` }, { label: houseName(topic.houseIndex) }]} />
      <div className="learn-article-hero"><span className="learn-eyebrow">PLANETARY PLACEMENT · HOUSE {topic.houseIndex + 1}</span><h1>{topic.graha.name} in the {houseName(topic.houseIndex)}</h1><LearnDescription descriptionKey={learnDescriptionKey.placement(topic.graha.slug, topic.houseIndex + 1)} fallback={`${topic.graha.name} in the ${houseName(topic.houseIndex)} description`} /></div>
      <section className="learn-article-section">
        <div className="learn-section-heading"><div><span>TWELVE RASHI COMBINATIONS</span><h2>{topic.graha.name} in the {houseName(topic.houseIndex)}</h2></div></div>
        <div className="learn-rashi-grid">{rashis.map((rashi, index) => <Link href={`/learn/grahas/${topic.graha.slug}/${houseSlug(topic.houseIndex)}/${rashi.slug}`} key={rashi.slug}><span>{String(index + 1).padStart(2, "0")}</span><b>{topic.graha.name} in the {houseName(topic.houseIndex)} in {rashi.name}</b><i>→</i></Link>)}</div>
      </section>
    </LearnShell>;
  }

  if (topic.kind === "combination") {
    const title = `${topic.graha.name} in the ${houseName(topic.houseIndex)} in ${topic.rashi.name}`;
    const basePath = `/learn/grahas/${topic.graha.slug}/${houseSlug(topic.houseIndex)}`;
    return <LearnShell activePath={path}>
      <LearnBreadcrumbs items={[{ label: "Grahas", href: "/learn#grahas" }, { label: topic.graha.name, href: `/learn/grahas/${topic.graha.slug}` }, { label: houseName(topic.houseIndex), href: basePath }, { label: topic.rashi.name }]} />
      <article className="learn-reading-article">
        <div className="learn-article-hero"><span className="learn-eyebrow">{topic.graha.name.toUpperCase()} · HOUSE {topic.houseIndex + 1} · {topic.rashi.name.toUpperCase()}</span><h1>{title}</h1><LearnDescription descriptionKey={learnDescriptionKey.combination(topic.graha.slug, topic.houseIndex + 1, topic.rashi.slug)} fallback={`${title} description`} /></div>
        <div className="learn-reading-content">
          <h2>Guide outline</h2><p>This page is the dedicated guide for {title}. Its interpretation, key themes, examples, and related guidance will appear here.</p>
          <h2>Explore this house</h2><p>Compare the other rashis for {topic.graha.name} in the {houseName(topic.houseIndex)}.</p>
          <div className="learn-rashi-pills">{rashis.map((rashi) => <Link className={rashi.slug === topic.rashi.slug ? "active" : ""} href={`${basePath}/${rashi.slug}`} key={rashi.slug}>{rashi.name}</Link>)}</div>
        </div>
      </article>
    </LearnShell>;
  }

  if (topic.kind === "house") {
    return <LearnShell activePath={path}>
      <LearnBreadcrumbs items={[{ label: "Houses", href: "/learn#houses" }, { label: houseName(topic.houseIndex) }]} />
      <div className="learn-article-hero"><span className="learn-eyebrow">HOUSE {String(topic.houseIndex + 1).padStart(2, "0")}</span><h1>The {houseName(topic.houseIndex)} in Vedic Astrology</h1><LearnDescription descriptionKey={learnDescriptionKey.house(topic.houseIndex + 1)} fallback={`The ${houseName(topic.houseIndex)} description`} /></div>
      <section className="learn-article-section"><div className="learn-section-heading"><div><span>GRAHA PLACEMENTS</span><h2>Explore each graha in the {houseName(topic.houseIndex)}</h2></div></div>
        <div className="learn-house-grid">{grahas.map((graha) => <Link href={`/learn/grahas/${graha.slug}/${houseSlug(topic.houseIndex)}`} key={graha.slug}><span>✦</span><b>{graha.name} in the {houseName(topic.houseIndex)}</b><i>→</i></Link>)}</div>
      </section>
    </LearnShell>;
  }

  if (topic.kind === "nakshatra") {
    const index = nakshatras.findIndex((item) => item.slug === topic.nakshatra.slug);
    return <LearnShell activePath={path}>
      <LearnBreadcrumbs items={[{ label: "Nakshatras", href: "/learn#nakshatras" }, { label: topic.nakshatra.name }]} />
      <article className="learn-reading-article">
        <div className="learn-article-hero"><span className="learn-eyebrow">NAKSHATRA GUIDE · {String(index + 1).padStart(2, "0")} OF 27</span><h1>{topic.nakshatra.name} Nakshatra</h1><LearnDescription descriptionKey={learnDescriptionKey.nakshatra(topic.nakshatra.slug)} fallback={`${topic.nakshatra.name} description`} /></div>
      </article>
    </LearnShell>;
  }

  return notFound();
}
