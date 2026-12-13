import Image from "next/image";
import Link from "next/link";

export default function SiteHeader() {
  const links = [
    { label: "Home", href: "/" },
    { label: "Yearly Horoscope", href: "/yearly-horoscope" },
    { label: "Marriage Compatibility", href: "/marriage-compatibility" },
    { label: "Celebrity Kundali", href: "/celebrity-Kundali" },
    { label: "Learn", href: "/learn" },
  ];

  return <header className="home-header">
    <Link className="home-brand" href="/">
      <Image src="/app_icon.png" alt="Sripada logo" width={42} height={42} />
      <span>Sripada<small>Astro Panchang</small></span>
    </Link>
    <nav aria-label="Main navigation">
      {links.map((link) => <Link href={link.href} prefetch={link.label === "Yearly Horoscope" ? false : undefined} key={link.label}>{link.label}</Link>)}
    </nav>
    <a className="header-chart-link" href="https://play.google.com/store/apps/details?id=com.sripada.panchangam" target="_blank" rel="noopener noreferrer">Get the app <svg aria-hidden="true" viewBox="0 0 16 16"><path d="M4 12 12 4M5 4h7v7" /></svg></a>
  </header>;
}
