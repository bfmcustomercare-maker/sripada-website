import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free Vedic Birth Chart Calculator | Sripada",
  description: "Create a Vedic birth chart using date, time, and birthplace. Explore your Ascendant, Moon sign, nakshatra, planetary positions, and South or North Indian chart layout.",
  openGraph: {
    title: "Vedic Birth Chart Calculator | Sripada",
    description: "Enter birth details to calculate a Vedic Kundali with Ascendant, Moon sign, nakshatra, planetary placements, and chart views.",
    type: "website",
  },
};

export default function BirthChartLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
