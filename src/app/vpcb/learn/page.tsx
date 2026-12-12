"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { grahas, houseName, houses, nakshatras, rashis } from "../../learn/learn-data";
import { learnDescriptionKey, learnDescriptionRepository, type LearnDescriptions } from "../../learn/learn-description-repository";

type Category = "graha" | "house" | "nakshatra" | "placement" | "combination";

export default function LearnAdminPage() {
  const [category, setCategory] = useState<Category>("graha");
  const [grahaSlug, setGrahaSlug] = useState(grahas[0].slug);
  const [houseIndex, setHouseIndex] = useState(0);
  const [nakshatraSlug, setNakshatraSlug] = useState(nakshatras[0].slug);
  const [rashiSlug, setRashiSlug] = useState(rashis[0].slug);
  const [descriptions, setDescriptions] = useState<LearnDescriptions>({});
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("Loading saved descriptions…");

  useEffect(() => {
    let active = true;
    learnDescriptionRepository.readAll().then((saved) => {
      if (!active) return;
      setDescriptions(saved);
      setNotice("Descriptions are saved in this browser.");
    }).catch(() => {
      setNotice("Could not read saved descriptions. You can import a backup JSON file.");
    });
    return () => { active = false; };
  }, []);

  const descriptionKey = useMemo(() => {
    if (category === "graha") return learnDescriptionKey.graha(grahaSlug);
    if (category === "house") return learnDescriptionKey.house(houseIndex + 1);
    if (category === "nakshatra") return learnDescriptionKey.nakshatra(nakshatraSlug);
    if (category === "placement") return learnDescriptionKey.placement(grahaSlug, houseIndex + 1);
    return learnDescriptionKey.combination(grahaSlug, houseIndex + 1, rashiSlug);
  }, [category, grahaSlug, houseIndex, nakshatraSlug, rashiSlug]);

  const itemLabel = useMemo(() => {
    const grahaName = grahas.find((item) => item.slug === grahaSlug)?.name ?? "Graha";
    if (category === "graha") return `${grahaName} in Vedic Astrology`;
    if (category === "house") return `The ${houseName(houseIndex)} in Vedic Astrology`;
    if (category === "nakshatra") return `${nakshatras.find((item) => item.slug === nakshatraSlug)?.name ?? "Nakshatra"} Nakshatra`;
    if (category === "placement") return `${grahaName} in the ${houseName(houseIndex)}`;
    return `${grahaName} in the ${houseName(houseIndex)} in ${rashis.find((item) => item.slug === rashiSlug)?.name ?? "Rashi"}`;
  }, [category, grahaSlug, houseIndex, nakshatraSlug, rashiSlug]);

  useEffect(() => {
    setDraft(descriptions[descriptionKey] ?? "");
  }, [descriptionKey, descriptions]);

  async function saveDescription() {
    try {
      const next = await learnDescriptionRepository.save(descriptionKey, draft);
      setDescriptions(next);
      setNotice(draft.trim() ? `Saved description for ${itemLabel}.` : `Cleared description for ${itemLabel}.`);
    } catch {
      setNotice("Could not save this description.");
    }
  }

  function exportDescriptions() {
    const file = new Blob([JSON.stringify(descriptions, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "sripada-learn-descriptions.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function importDescriptions(file?: File) {
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || Object.values(parsed).some((value) => typeof value !== "string")) {
        throw new Error("Expected a JSON object containing description strings.");
      }
      const imported = parsed as LearnDescriptions;
      await learnDescriptionRepository.replaceAll(imported);
      setDescriptions(imported);
      setNotice(`Imported ${Object.keys(imported).length} descriptions.`);
    } catch (error) {
      setNotice(error instanceof Error ? `Import failed: ${error.message}` : "Import failed.");
    }
  }

  return <main className="learn-admin-page">
    <header className="learn-admin-header"><div><span>SRIPADA · LEARN</span><h1>Description editor</h1><p>Write and save descriptions for every Learn guide.</p></div><Link href="/learn">Back to Learn →</Link></header>
    <section className="learn-admin-card">
      <div className="learn-admin-card-heading"><div><span>EDIT CONTENT</span><h2>{itemLabel}</h2></div><small>{descriptions[descriptionKey]?.trim() ? "Description saved" : "No description saved"}</small></div>
      <label className="learn-admin-field">Page type<select value={category} onChange={(event) => setCategory(event.target.value as Category)}>
        <option value="graha">Graha</option><option value="house">House</option><option value="nakshatra">Nakshatra</option><option value="placement">Graha in a house</option><option value="combination">Graha, house, and rashi</option>
      </select></label>
      {(category === "graha" || category === "placement" || category === "combination") && <label className="learn-admin-field">Graha<select value={grahaSlug} onChange={(event) => setGrahaSlug(event.target.value)}>{grahas.map((item) => <option value={item.slug} key={item.slug}>{item.name}</option>)}</select></label>}
      {(category === "house" || category === "placement" || category === "combination") && <label className="learn-admin-field">House<select value={houseIndex} onChange={(event) => setHouseIndex(Number(event.target.value))}>{houses.map((house, index) => <option value={index} key={house}>{house}</option>)}</select></label>}
      {category === "nakshatra" && <label className="learn-admin-field">Nakshatra<select value={nakshatraSlug} onChange={(event) => setNakshatraSlug(event.target.value)}>{nakshatras.map((item) => <option value={item.slug} key={item.slug}>{item.name}</option>)}</select></label>}
      {category === "combination" && <label className="learn-admin-field">Rashi<select value={rashiSlug} onChange={(event) => setRashiSlug(event.target.value)}>{rashis.map((item) => <option value={item.slug} key={item.slug}>{item.name}</option>)}</select></label>}
      <label className="learn-admin-field">Description<textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={10} placeholder={`Enter the ${itemLabel} description…`} /></label>
      <div className="learn-admin-actions"><button type="button" onClick={saveDescription}>Save description</button><span>{notice}</span></div>
    </section>
    <section className="learn-admin-tools"><div><h2>Saved descriptions</h2><p>{Object.keys(descriptions).length} descriptions saved in this browser.</p></div><div className="learn-admin-actions"><button type="button" className="secondary" onClick={exportDescriptions}>Export JSON</button><label className="learn-admin-import">Import JSON<input type="file" accept="application/json,.json" onChange={(event) => void importDescriptions(event.target.files?.[0])} /></label></div></section>
  </main>;
}
