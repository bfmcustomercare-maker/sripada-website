import type { Metadata } from "next";
import "./globals.css";
import "./home-page.css";
import "./learn/learn-page.css";
import "./celebrity-charts/celebrity-charts.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://sripadapanchaang.com"),
  title: "What Is Vedic Astrology? Birth Charts & Panchangam | Sripada",
  description: "Learn what Vedic astrology is and how Jyotisha interprets planetary positions, nakshatras, karma, and birth charts. Explore Sripada’s astrology guides and Panchangam.",
  keywords: ["Vedic astrology", "what is Vedic astrology", "Jyotisha", "birth chart", "planetary positions", "nakshatra", "Panchangam"],
  openGraph: {
    title: "What Is Vedic Astrology? | Sripada",
    description: "Understand Vedic astrology, planetary positions, nakshatras, karma, and birth charts with Sripada.",
    type: "website",
    siteName: "Sripada",
    locale: "en_IN",
  },
  icons: { icon: "/app_icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
