import Image from "next/image";
import Link from "next/link";
import PlanetStrip from "./planet-strip";
import HomeBirthForm from "./home-birth-form";
import WeekdaySloka from "./weekday-sloka";
import RotatingFeature from "./rotating-feature";
import SiteHeader from "./site-header";

export default function Home() {
  const yearlyHoroscopeUrl = "/yearly-horoscope";
  return <main className="home-page">
    <SiteHeader />
    <div className="home-sloka-band"><WeekdaySloka /></div>

    <section className="home-hero">
      <div className="hero-left-column">
        <div className="hero-copy-home">
          <h1>Download <span className="hero-brand-word">Sripada</span><br /><span className="for-feature-line"><em>for:</em> <RotatingFeature /></span></h1>
          <p className="hero-site-description">Explore astrology for everyday life through personal charts, practical guides, auspicious timings, and devotional wisdom.</p>
        </div>
        <PlanetStrip />
        <div className="hero-actions">
          <Link className="hero-action-primary" href="/learn">Learn <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M4 12 12 4M5 4h7v7" /></svg></Link>
          <Link className="hero-action-secondary" href={yearlyHoroscopeUrl}>Yearly Horoscope <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M4 12 12 4M5 4h7v7" /></svg></Link>
        </div>
        <blockquote className="leader-quote"><strong>“A good leader always climbs the highest mountain before a battle. He needs to see… as far as he can see.”</strong></blockquote>
      </div>
      <HomeBirthForm />
    </section>

    <section className="discover-section" id="discover">
      <div className="astrology-intro">
        <div className="astrology-intro-body">
          <div className="atma-journey">
            <div className="atma-map" aria-label="Illustrated route of the Atma's journey from janma, through karma and astrology, toward Moksha">
              <svg className="atma-map-route" viewBox="0 0 1000 190" preserveAspectRatio="none" role="presentation">
                <defs>
                  <linearGradient id="atma-route-gradient" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stopColor="#d8b985"/><stop offset="52%" stopColor="#c26d53"/><stop offset="100%" stopColor="#a77732"/></linearGradient>
                </defs>
                <path className="atma-route-base" d="M90 128 C180 128 180 100 300 100 S430 20 520 20 S650 52 740 52 S830 90 910 90" />
                <path className="atma-route-draw" d="M90 128 C180 128 180 100 300 100 S430 20 520 20 S650 52 740 52 S830 90 910 90" />
                <circle className="atma-traveler" r="8"><animateMotion dur="12s" repeatCount="indefinite" path="M90 128 C180 128 180 100 300 100 S430 20 520 20 S650 52 740 52 S830 90 910 90" /></circle>
              </svg>
              <div className="atma-map-stops">
                <div className="atma-map-stop"><span className="atma-stop-dot">01</span><span>ATMA</span></div>
                <div className="atma-map-stop"><span className="atma-stop-dot">02</span><span>KARMA JUNCTION</span></div>
                <div className="atma-map-stop atma-map-summit"><span className="atma-stop-dot">03</span><span>ASTROLOGY</span></div>
                <div className="atma-map-stop atma-map-destination"><span className="atma-stop-dot">✦</span><span>MOKSHA</span></div>
              </div>
            </div>
            <div className="atma-story-stops">
              <article className="atma-story-stop">
                <span className="atma-story-number">01 <i /> ATMA</span>
                <p>In the spiritual view behind this tradition, every Atma journeys toward Moksha. Each janma is a new chapter: a chance to live, learn, and work through karma carried forward from past lives. The choices made in this life shape how that journey continues.</p>
              </article>
              <article className="atma-story-stop">
                <span className="atma-story-number">02 <i /> THE JUNCTION</span>
                <p>With each birth, however, the Atma forgets its destination and the experiences of earlier lives. In the present janma, we may not understand the karma we carry or know which direction to take. Life can feel like standing at a junction, surrounded by roads and unsure which one to choose.</p>
              </article>
              <article className="atma-story-stop">
                <span className="atma-story-number">03 <i /> ASTROLOGY</span>
                <p>Astrology offers a way to reflect on that journey. By considering a birth chart, planetary positions, nakshatras, and their timing, it can help us think about our strengths, challenges, and opportunities. It does not make our choices for us; it offers perspective so we can choose our path with greater understanding.</p>
              </article>
            </div>
          </div>
          <div className="astrology-overview">
            <h2>What is Vedic astrology?</h2>
            <p className="astrology-definition"><strong>Vedic astrology, also known as Jyotisha, is a traditional Indian system for interpreting planetary positions and nakshatras.</strong> It uses these celestial patterns to explore a person’s birth chart, life themes, and the timing of important periods.</p>
          </div>
        </div>
      </div>
    </section>

    <footer className="home-footer" id="about"><Link className="footer-brand-link" href="/"><Image src="/app_icon.png" alt="" width={26} height={26}/><b>Sripada</b></Link><span>© {new Date().getFullYear()} Sripada</span></footer>
  </main>;
}
