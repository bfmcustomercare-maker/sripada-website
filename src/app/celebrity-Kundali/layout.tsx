import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Celebrity Kundali & Vedic Birth Charts | Sripada",
  description: "Browse celebrity Kundalis and Vedic birth charts. Find available birth details, planetary positions, Ascendant, Moon sign, nakshatra, and South or North Indian chart views.",
  openGraph: {
    title: "Celebrity Kundali Directory | Sripada",
    description: "Explore celebrity Vedic birth charts, planetary placements, and available birth details in the Sripada Kundali directory.",
    type: "website",
  },
};

export default function CelebrityKundaliLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
