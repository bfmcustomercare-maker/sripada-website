import type { Metadata } from "next";
import Link from "next/link";
import LearnShell from "./learn-shell";
import { grahas, houses, nakshatras } from "./learn-data";

export const metadata: Metadata = {
  title: "Learn Vedic Astrology | Grahas, Houses & Nakshatras | Sripada",
  description: "Explore a structured guide to Vedic astrology, with learning paths for the nine grahas, twelve houses, twenty-seven nakshatras, and planetary placements.",
};

export default function LearnHome() {
  return <LearnShell>
    <section className="learn-welcome">
      <span className="learn-eyebrow">Sripada Astrology Library</span>
      <h1>Learn Vedic astrology</h1>
      <p>Browse guides to grahas, houses, and nakshatras. Follow a topic from its fundamentals to individual planetary placements and sign combinations.</p>
    </section>
    <aside className="learn-app-banner">
      <div><span>CONTINUE YOUR ASTROLOGY JOURNEY</span><b>Explore more with the Sripada app</b><small>Get detailed Panchangam, horoscope, and astrology features in one place.</small></div>
      <a href="https://play.google.com/store/apps/details?id=com.sripada.panchangam" target="_blank" rel="noopener noreferrer">Get the app <svg className="external-arrow-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 12 12 4M5 4h7v7" /></svg></a>
    </aside>

    <section className="learn-index-section" id="grahas">
      <div className="learn-section-heading"><div><h2>Explore the grahas</h2></div><p>Choose a graha, then follow its placement through each of the twelve houses and rashis.</p></div>
      <div className="learn-graha-grid">{grahas.map((graha, index) => <Link href={`/learn/grahas/${graha.slug}`} className="learn-graha-card" key={graha.slug}>
        <span>{String(index + 1).padStart(2, "0")}</span><b>{graha.name}</b><i>→</i>
      </Link>)}</div>
    </section>

    <section className="learn-index-section" id="houses">
      <div className="learn-section-heading"><div><h2>Browse by house</h2></div><p>Read about a house across the grahas, then explore the individual placements.</p></div>
      <div className="learn-house-grid">{houses.map((house, index) => <Link href={`/learn/houses/${index + 1}`} key={house}><span>{String(index + 1).padStart(2, "0")}</span><b>{house}</b><i>→</i></Link>)}</div>
    </section>

    <section className="learn-index-section" id="nakshatras">
      <div className="learn-section-heading"><div><h2>Explore nakshatras</h2></div><p>Open a dedicated guide for each of the twenty-seven nakshatras.</p></div>
      <div className="learn-nakshatra-grid">{nakshatras.map((nakshatra, index) => <Link href={`/learn/nakshatras/${nakshatra.slug}`} key={nakshatra.slug}><span>{String(index + 1).padStart(2, "0")}</span>{nakshatra.name}<svg className="external-arrow-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 12 12 4M5 4h7v7" /></svg></Link>)}</div>
    </section>

  </LearnShell>;
}
