"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { yearlySigns } from "../../yearly-horoscope/yearly-horoscope-content";
import { yearlyClientRepository } from "../../yearly-horoscope/yearly-client-repository";
import { defaultYearlyData, type EditableYearlyData, type YearlySectionKey } from "../../yearly-horoscope/yearly-repository";

const fields: { key: YearlySectionKey; label: string }[] = [
  { key: "jobBusiness", label: "Job & Business" },
  { key: "financial", label: "Financial" },
  { key: "family", label: "Family" },
  { key: "education", label: "Education" },
  { key: "health", label: "Health" },
];
const metricFields = [
  { key: "income", label: "Income" },
  { key: "expenses", label: "Expenses" },
  { key: "recognition", label: "Recognition" },
  { key: "caution", label: "Caution" },
] as const;

export default function YearlyHoroscopeAdminPage() {
  const [data, setData] = useState<EditableYearlyData>(() => defaultYearlyData());
  const [selectedId, setSelectedId] = useState(yearlySigns[0].id);
  const [notice, setNotice] = useState("Loading saved horoscope…");
  const [busy, setBusy] = useState(false);
  const selected = data.signs.find((sign) => sign.id === selectedId) ?? data.signs[0];

  useEffect(() => {
    let active = true;
    yearlyClientRepository.read().then((saved) => {
      if (!active) return;
      setData(saved);
      setNotice("Loaded yearly horoscope content.");
    }).catch(() => setNotice("Could not load Firestore content. Check your connection and database rules."));
    return () => { active = false; };
  }, []);

  function updateSection(key: YearlySectionKey, value: string) {
    setData((current) => ({ ...current, signs: current.signs.map((sign) => sign.id === selectedId ? { ...sign, [key]: value } : sign) }));
  }

  async function save() {
    setBusy(true);
    try {
      await yearlyClientRepository.save(data);
      setNotice(`${selected.name} horoscope and year ${data.year} saved.`);
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? String(error.code) : "unknown";
      setNotice(code === "permission-denied"
        ? "Firestore denied this write. Publish the yearlyHoroscope rule, then sign in again."
        : `Could not save to Firestore (${code}). Check your connection and Firebase configuration.`);
    } finally {
      setBusy(false);
    }
  }

  return <main className="learn-admin-page">
    <header className="learn-admin-header"><div><span>SRIPADA · YEARLY HOROSCOPE</span><h1>Yearly Horoscope editor</h1><p>Edit the year and the five reading sections for each Rashi.</p></div><Link href="/vpcb">← Admin home</Link></header>
    <section className="learn-admin-card yearly-admin-card">
      <div className="learn-admin-card-heading"><div><span>EDIT PREDICTIONS</span><h2>{selected.name}</h2></div><small>Saved to Firestore</small></div>
      <label className="learn-admin-field">Year<input type="number" value={data.year} onChange={(event) => setData((current) => ({ ...current, year: Number(event.target.value) }))} /></label>
      <label className="learn-admin-field">Rashi<select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>{data.signs.map((sign) => <option value={sign.id} key={sign.id}>{sign.name}</option>)}</select></label>
      <div className="yearly-admin-metrics">{metricFields.map((field) => <label className="learn-admin-field" key={field.key}>{field.label}<input type="number" min="0" step="1" value={selected[field.key]} onChange={(event) => setData((current) => ({ ...current, signs: current.signs.map((sign) => sign.id === selectedId ? { ...sign, [field.key]: Number(event.target.value) } : sign) }))} /></label>)}</div>
      {fields.map((field) => <label className="learn-admin-field yearly-admin-textarea" key={field.key}>{field.label}<textarea value={selected[field.key]} onChange={(event) => updateSection(field.key, event.target.value)} rows={5} placeholder={`Write the ${field.label.toLowerCase()} prediction for ${selected.name}…`} /></label>)}
      <div className="learn-admin-actions"><button type="button" onClick={() => void save()} disabled={busy}>{busy ? "Saving…" : "Save horoscope"}</button><span aria-live="polite">{notice}</span></div>
    </section>
  </main>;
}
