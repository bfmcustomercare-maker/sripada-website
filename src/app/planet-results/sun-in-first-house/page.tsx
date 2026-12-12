import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import SiteHeader from "../../site-header";

export const metadata: Metadata = {
  title: "Sun in the 1st House | Sripada",
  description: "A clear guide to the traditional Vedic astrology interpretation of the Sun in the first house.",
};

const contents = ["At a glance", "How it may show up", "What changes the reading"];

export default function SunInFirstHousePage() {
  return <main className="home-page guide-page">
    <SiteHeader />

    <div className="guide-shell">
      <Link className="guide-back" href="/#learn">← <span>All astrology guides</span></Link>
      <section className="guide-hero">
        <div className="guide-hero-copy">
          <div className="guide-kicker"><span>PLANET RESULTS</span><i /> NATAL CHART · HOUSE 01</div>
          <h1>Sun in the<br /><em>1st House</em></h1>
          <p>A guide to how the Sun’s themes of vitality, identity, and purpose are traditionally read when placed in the house of self.</p>
          <div className="guide-reading-note"><span>✧</span> A placement is one part of a whole chart. Read this as a starting point, not a fixed prediction.</div>
        </div>
        <div className="guide-sun-art" aria-hidden="true"><div className="guide-sun-orbit orbit-one" /><div className="guide-sun-orbit orbit-two" /><span>☼</span><small>SURYA</small></div>
      </section>

      <div className="guide-layout">
        <aside className="guide-toc"><span>IN THIS GUIDE</span>{contents.map((item, index) => <a href={`#guide-section-${index + 1}`} key={item}><b>0{index + 1}</b>{item}</a>)}</aside>
        <article className="guide-article">
          <section className="guide-at-glance" id="guide-section-1">
            <div className="guide-section-heading"><span>01</span><h2>At a glance</h2></div>
            <p>In Vedic astrology, the first house (Lagna or Ascendant) is associated with the body, temperament, and the way a person meets the world. The Sun represents vitality, confidence, leadership, and one’s sense of purpose. Together, this placement often brings these solar themes close to a person’s outward identity.</p>
            <div className="guide-keywords"><span>Presence</span><span>Initiative</span><span>Self-expression</span><span>Purpose</span></div>
          </section>

          <section className="guide-content-section" id="guide-section-2">
            <div className="guide-section-heading"><span>02</span><h2>How it may show up</h2></div>
            <p>When supported in the chart, this placement may describe someone who is comfortable taking initiative, visible in their community, or motivated to lead by example. A clear sense of direction can become a source of confidence, especially when personal goals are connected to meaningful work.</p>
            <p>At other times, strong identification with achievement or recognition can make it harder to share the spotlight or hear another perspective. The useful practice is to let confidence make room for humility, collaboration, and rest.</p>
            <div className="guide-reflection"><span>✧</span><p><b>A question to reflect on</b><br />How can you express your strengths while staying open to the people around you?</p></div>
          </section>

          <section className="guide-content-section" id="guide-section-3">
            <div className="guide-section-heading"><span>03</span><h2>What changes the reading</h2></div>
            <p>This is a broad introductory reading. The Sun’s sign, degree, dignity, aspects, conjunctions, and house rulership all affect how it is interpreted. The Ascendant sign sets the chart context, while planetary periods and current transits describe different timing layers.</p>
            <p>For a personal reading, consider the full birth chart with accurate birth time and place. No single placement can describe a whole person or guarantee a particular outcome.</p>
          </section>

          <Link className="guide-next-link" href="/birth-chart"><span><small>EXPLORE YOUR OWN PLACEMENTS</small><b>Create a birth chart</b></span><span>→</span></Link>
        </article>
      </div>
    </div>

    <footer className="home-footer"><Link className="footer-brand-link" href="/"><Image src="/app_icon.png" alt="" width={26} height={26}/><b>Sripada</b></Link><span>Rooted in tradition. Made for today.</span><span>© {new Date().getFullYear()} Sripada</span></footer>
  </main>;
}
