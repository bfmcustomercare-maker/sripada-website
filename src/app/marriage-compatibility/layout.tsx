import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Vedic Marriage Compatibility Calculator | Sripada",
  description: "Compare two birth charts with traditional Vedic marriage matching. Enter each person's birth date, time, and place to review Ashtakoota Guna, Nakshatra Bala, and compatibility factors.",
  openGraph: {
    title: "Vedic Marriage Compatibility | Sripada",
    description: "Review traditional Ashtakoota Guna and other Vedic compatibility factors from two sets of birth details.",
    type: "website",
  },
};

export default function MarriageCompatibilityLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
