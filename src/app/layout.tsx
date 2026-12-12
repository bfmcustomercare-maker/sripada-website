import type { Metadata } from "next";
import "./globals.css";
import "./home-page.css";
import "./learn/learn-page.css";
import "./celebrity-charts/celebrity-charts.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://sripadapanchaang.com"),
  title: "Vedic Astrology, Birth Charts & Horoscopes | Sripada",
  description: "Explore Vedic astrology with Sripada: learn about grahas, houses, and nakshatras; calculate a birth chart; compare marriage compatibility; and read yearly horoscopes for all twelve Rashis.",
  keywords: ["Vedic astrology", "what is Vedic astrology", "Jyotisha", "birth chart", "planetary positions", "nakshatra", "Panchangam"],
  openGraph: {
    title: "Vedic Astrology, Birth Charts & Horoscopes | Sripada",
    description: "Learn Vedic astrology, explore birth charts and nakshatras, compare traditional marriage compatibility, and read yearly Rashi predictions with Sripada.",
    type: "website",
    siteName: "Sripada",
    locale: "en_IN",
  },
  icons: { icon: "/app_icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
