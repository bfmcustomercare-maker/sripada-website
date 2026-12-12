import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Marriage Compatibility Results | Sripada",
  description: "View the traditional Vedic compatibility analysis for the birth details entered in this session.",
  robots: { index: false, follow: false },
};

export default function MarriageCompatibilityResultLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
