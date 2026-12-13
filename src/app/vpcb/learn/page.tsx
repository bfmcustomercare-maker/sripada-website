"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { grahas, houseName, houses, nakshatras, rashis } from "../../learn/learn-data";
import { learnDescriptionKey, learnDescriptionRepository, type LearnDescriptions } from "../../learn/learn-description-repository";

type Category = "graha" | "house" | "nakshatra" | "placement" | "combination";

function parseParagraphJson(value: string) {
  const parsed: unknown = JSON.parse(value);
  const paragraphs = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object" && !Array.isArray(parsed) && Array.isArray((parsed as { paragraphs?: unknown }).paragraphs)
      ? (parsed as { paragraphs: unknown[] }).paragraphs
      : null;
  if (!paragraphs || paragraphs.some((paragraph) => typeof paragraph !== "string")) {
    throw new Error('Description must be a JSON array of strings, e.g. ["First paragraph", "Second paragraph"].');
  }
  return paragraphs.map((paragraph) => (paragraph as string).trim()).filter(Boolean);
}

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
    (async () => {
      const migrated = await learnDescriptionRepository.migrateLocalDescriptionsIfEmpty();
      const saved = await learnDescriptionRepository.readAll();
      return { saved, migrated };
    })().then(({ saved, migrated }) => {
      if (!active) return;
      setDescriptions(saved);
      setNotice(migrated ? `Migrated ${migrated} local description(s) to shared Firestore storage.` : "Descriptions are shared through Firestore.");
    }).catch(() => {
      setNotice("Could not read Firestore descriptions. Check your connection and Firestore rules.");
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
    setDraft(JSON.stringify(descriptions[descriptionKey] ?? [], null, 2));
  }, [descriptionKey, descriptions]);

  async function saveDescription() {
    try {
      const paragraphs = parseParagraphJson(draft);
      const next = await learnDescriptionRepository.save(descriptionKey, paragraphs);
      setDescriptions(next);
      setNotice(paragraphs.length ? `Saved ${paragraphs.length} paragraph(s) for ${itemLabel}.` : `Cleared description for ${itemLabel}.`);
    } catch (error) {
      setNotice(error instanceof Error ? `Invalid description JSON: ${error.message}` : "Could not save this description.");
    }
  }

  function normalizeImportedDescriptions(value: unknown): LearnDescriptions {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected a JSON object of descriptions.");
    const result: LearnDescriptions = {};
    for (const [key, description] of Object.entries(value)) {
      if (typeof description === "string") {
        result[key] = description.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
      } else if (Array.isArray(description) && description.every((paragraph) => typeof paragraph === "string")) {
        result[key] = description.map((paragraph) => paragraph.trim()).filter(Boolean);
      } else {
        throw new Error(`Description “${key}” must be text or an array of paragraph strings.`);
      }
    }
    return result;
  }

  async function importDescriptions(file?: File) {
    if (!file) return;
    try {
      const imported = normalizeImportedDescriptions(JSON.parse(await file.text()) as unknown);
      await learnDescriptionRepository.replaceAll(imported);
      setDescriptions(imported);
      setNotice(`Imported ${Object.keys(imported).length} descriptions.`);
    } catch {
      setNotice("Import failed. Check the JSON format, Firestore permissions, and connection.");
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


  return <main className="learn-admin-page">
    <header className="learn-admin-header"><div><span>SRIPADA · LEARN</span><h1>Description editor</h1><p>Write and save descriptions for every Learn guide.</p></div><Link href="/vpcb">Back to Admin →</Link></header>
    <section className="learn-admin-card">
      <div className="learn-admin-card-heading"><div><span>EDIT CONTENT</span><h2>{itemLabel}</h2></div><small>{descriptions[descriptionKey]?.length ? "Description saved" : "No description saved"}</small></div>
      <label className="learn-admin-field">Page type<select value={category} onChange={(event) => setCategory(event.target.value as Category)}>
        <option value="graha">Graha</option><option value="house">House</option><option value="nakshatra">Nakshatra</option><option value="placement">Graha in a house</option><option value="combination">Graha, house, and rashi</option>
      </select></label>
      {(category === "graha" || category === "placement" || category === "combination") && <label className="learn-admin-field">Graha<select value={grahaSlug} onChange={(event) => setGrahaSlug(event.target.value)}>{grahas.map((item) => <option value={item.slug} key={item.slug}>{item.name}</option>)}</select></label>}
      {(category === "house" || category === "placement" || category === "combination") && <label className="learn-admin-field">House<select value={houseIndex} onChange={(event) => setHouseIndex(Number(event.target.value))}>{houses.map((house, index) => <option value={index} key={house}>{house}</option>)}</select></label>}
      {category === "nakshatra" && <label className="learn-admin-field">Nakshatra<select value={nakshatraSlug} onChange={(event) => setNakshatraSlug(event.target.value)}>{nakshatras.map((item) => <option value={item.slug} key={item.slug}>{item.name}</option>)}</select></label>}
      {category === "combination" && <label className="learn-admin-field">Rashi<select value={rashiSlug} onChange={(event) => setRashiSlug(event.target.value)}>{rashis.map((item) => <option value={item.slug} key={item.slug}>{item.name}</option>)}</select></label>}
      <label className="learn-admin-field">Description JSON<textarea className="learn-description-json-editor" spellCheck={false} value={draft} onChange={(event) => setDraft(event.target.value)} rows={12} placeholder={'[\n  "First paragraph text.",\n  "Second paragraph text."\n]'} /><small>Enter a JSON array with one string per paragraph. You can also use {`{"paragraphs": ["First paragraph", "Second paragraph"]}`}.</small></label>
      <div className="learn-admin-actions"><button type="button" onClick={saveDescription}>Save description</button><span>{notice}</span></div>
    </section>
    <section className="learn-admin-tools"><div><h2>Saved descriptions</h2><p>{Object.keys(descriptions).length} descriptions shared through Firestore.</p></div><div className="learn-admin-actions"><button type="button" className="secondary" onClick={exportDescriptions}>Export JSON</button><label className="learn-admin-import">Import JSON<input type="file" accept="application/json,.json" onChange={(event) => void importDescriptions(event.target.files?.[0])} /></label></div></section>
  </main>;
}
