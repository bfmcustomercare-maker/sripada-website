import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPublicYearlyHoroscope } from "../../lib/firebase-server";
import yearlyData from "./yearly-data.json";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Yearly Horoscope ${yearlyData.year} | Sripada`,
  description: `Read ${yearlyData.year} yearly horoscope predictions for all twelve Rashis, with income, expenses, recognition, and caution figures.`,
};

export default async function YearlyHoroscopePage(): Promise<never> {
  const data = await getPublicYearlyHoroscope();
  redirect(`/yearly-horoscope/aries?year=${data.year}`);
}
