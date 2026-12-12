import Link from "next/link";
import type { ReactNode } from "react";
import SiteHeader from "../site-header";
import { grahas, houses, nakshatras } from "./learn-data";

export default function LearnShell({ children, activePath = "/learn" }: { children: ReactNode; activePath?: string }) {
  return <div className={`learn-site ${activePath === "/learn" ? "" : "learn-detail-site"}`}>
    <SiteHeader />
    <div className="learn-frame">
      <aside className="learn-sidebar" aria-label="Learning topics">
        <Link className={`learn-side-home ${activePath === "/learn" ? "active" : ""}`} href="/learn">Learn Home</Link>
        <details open>
          <summary>Grahas <span>⌄</span></summary>
          {grahas.map((graha) => <Link className={activePath.startsWith(`/learn/grahas/${graha.slug}`) ? "active" : ""} href={`/learn/grahas/${graha.slug}`} key={graha.slug}>{graha.name}</Link>)}
        </details>
        <details open>
          <summary>Houses <span>⌄</span></summary>
          {houses.map((house, index) => <Link className={activePath === `/learn/houses/${index + 1}` ? "active" : ""} href={`/learn/houses/${index + 1}`} key={house}>{house}</Link>)}
        </details>
        <details open>
          <summary>Nakshatras <span>⌄</span></summary>
          {nakshatras.map((nakshatra) => <Link className={activePath === `/learn/nakshatras/${nakshatra.slug}` ? "active" : ""} href={`/learn/nakshatras/${nakshatra.slug}`} key={nakshatra.slug}>{nakshatra.name}</Link>)}
        </details>
      </aside>
      <main className="learn-main">{children}</main>
    </div>
  </div>;
}

export function LearnBreadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return <nav className="learn-breadcrumbs" aria-label="Breadcrumb">
    <Link href="/learn">Learn</Link>{items.map((item, index) => <span key={`${item.label}-${index}`}>
      <i>/</i>{item.href ? <Link href={item.href}>{item.label}</Link> : <b>{item.label}</b>}
    </span>)}
  </nav>;
}
