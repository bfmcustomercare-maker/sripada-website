import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import yearlyData from "./yearly-data.json";
import type { EditableYearlySign } from "./yearly-repository";

export type YearlySign = (typeof yearlyData.signs)[number];
export const yearlySigns = yearlyData.signs as YearlySign[];
export const yearlySlug = (sign: YearlySign) => sign.name.toLowerCase().replaceAll(" ", "-");

const metricRows: { key: "income" | "expenses" | "recognition" | "caution"; label: string; color: string }[] = [
  { key: "income", label: "Income", color: "#2e7d32" },
  { key: "expenses", label: "Expenses", color: "#d32f2f" },
  { key: "recognition", label: "Recognition", color: "#f9a825" },
  { key: "caution", label: "Caution", color: "#5c6bc0" },
];
const readingSections: { key: keyof Pick<EditableYearlySign, "jobBusiness" | "financial" | "family" | "education" | "health">; label: string }[] = [
  { key: "jobBusiness", label: "Job & Business" },
  { key: "financial", label: "Financial Status & Assets" },
  { key: "family", label: "Family & Marriage" },
  { key: "education", label: "Education & Competitive Exams" },
  { key: "health", label: "Health" },
];

export function YearlySignGrid({ selectedId, year = yearlyData.year }: { selectedId?: string; year?: number }) {
  return <div className="yearly-sign-grid" aria-label="Select your zodiac sign">
    {yearlySigns.map((sign) => <Link className={`yearly-sign ${selectedId === sign.id ? "selected" : ""}`} aria-current={selectedId === sign.id ? "page" : undefined} href={`/yearly-horoscope/${yearlySlug(sign)}?year=${year}`} key={sign.id}>
      <Image src={sign.icon} alt={`${sign.name} Rashi`} width={58} height={58} />
      <span>{sign.name}</span>
    </Link>)}
  </div>;
}

export function YearlySignReading({ sign, year, intro }: { sign: EditableYearlySign; year: number; intro: string }) {
  return <section className="yearly-reading">
    <h2>{sign.name} Predictions for {year}</h2>
    <p className="yearly-intro">{intro}</p>
    <div className="yearly-metrics">{metricRows.map((metric) => <article className="yearly-metric" key={metric.key} style={{ "--metric-accent": metric.color } as CSSProperties}><span>{metric.label}</span><strong>{sign[metric.key]}</strong></article>)}</div>
    <aside className="celebrity-app-banner yearly-app-banner">
      <p>Download the Sripada app for your detailed Kundali analysis.</p>
      <a href="https://play.google.com/store/apps/details?id=com.sripada.panchangam" target="_blank" rel="noopener noreferrer">Get the app <svg className="external-arrow-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 12 12 4M5 4h7v7" /></svg></a>
    </aside>
    <article className="yearly-description-card"><h3>Yearly overview</h3><div className="yearly-divider" /><div className="yearly-description-text">{readingSections.map(({ key, label }) => <p key={key}><strong>{label}:</strong> {sign[key]}</p>)}</div></article>
  </section>;
}
