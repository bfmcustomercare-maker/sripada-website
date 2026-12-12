"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import type { Celebrity } from "../../celebrity-charts/celebrity-data";
import { celebrityRepository } from "../../celebrity-charts/celebrity-repository";
import { calculateBirthChart, geocodeBirthPlace, searchBirthPlaces, type BirthPlaceSuggestion } from "../../celebrity-charts/birth-chart-calculator";
import { celebrityChartImageUrl } from "../../celebrity-charts/chart-image-url";
import { saveCelebrityMedia } from "../../celebrity-charts/celebrity-media-repository";

type CelebrityForm = Omit<Celebrity, "slug">;
const emptyForm: CelebrityForm = { name: "", birthDate: "", birthTime: "", birthPlace: "", sex: "", rashi: "", birthNakshatra: "", ascendant: "", image: "", latitude: undefined, longitude: undefined, planetPositions: [], chartCalculatedAt: "", chartImages: undefined };

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export default function CelebrityAdminPage() {
  const [profiles, setProfiles] = useState<Celebrity[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [form, setForm] = useState<CelebrityForm>(emptyForm);
  const [filter, setFilter] = useState("");
  const [notice, setNotice] = useState("Loading celebrity profiles…");
  const [ready, setReady] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [placeSuggestions, setPlaceSuggestions] = useState<BirthPlaceSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);

  useEffect(() => {
    let active = true;
    celebrityRepository.readAll().then((items) => {
      if (!active) return;
      setProfiles(items);
      setNotice("Choose a celebrity to edit or add a profile.");
      setReady(true);
    }).catch(() => {
      setNotice("Could not load saved profiles.");
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const query = form.birthPlace.trim();
    let active = true;
    if (query.length < 3 || (form.latitude !== undefined && form.longitude !== undefined)) {
      setPlaceSuggestions([]);
      setSuggestionsLoading(false);
      return () => { active = false; };
    }
    setSuggestionsLoading(true);
    const timeout = window.setTimeout(() => {
      searchBirthPlaces(query).then((items) => {
        if (active) setPlaceSuggestions(items);
      }).catch(() => {
        if (active) setPlaceSuggestions([]);
      }).finally(() => {
        if (active) setSuggestionsLoading(false);
      });
    }, 400);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [form.birthPlace, form.latitude, form.longitude]);

  const shownProfiles = useMemo(() => profiles.filter((profile) => profile.name.toLowerCase().includes(filter.toLowerCase())), [profiles, filter]);

  function edit(profile: Celebrity) {
    setSelectedSlug(profile.slug);
    const { slug: _slug, ...values } = profile;
    setForm({ ...values, rashi: values.rashi || "", birthNakshatra: values.birthNakshatra || "", ascendant: values.ascendant || "" });
    setNotice(`Editing ${profile.name}.`);
  }

  function addNew() {
    setSelectedSlug(null);
    setForm(emptyForm);
    setNotice("Add a new celebrity profile.");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (calculating) return;
    let profileData = form;
    if (form.birthDate && form.birthTime && form.birthPlace.trim() && !form.planetPositions?.length) {
      setCalculating(true);
      setNotice("Calculating the birth chart before saving…");
      try {
        const coordinates = form.latitude !== undefined && form.longitude !== undefined
          ? { latitude: form.latitude, longitude: form.longitude }
          : await geocodeBirthPlace(form.birthPlace);
        const chart = await calculateBirthChart(form.birthDate, form.birthTime, coordinates);
        profileData = {
          ...form,
          latitude: chart.latitude,
          longitude: chart.longitude,
          rashi: chart.rashi,
          birthNakshatra: chart.birthNakshatra,
          ascendant: chart.ascendant,
          planetPositions: chart.planetPositions,
          chartCalculatedAt: new Date().toISOString(),
        };
        setForm(profileData);
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Could not calculate this birth chart.");
        setCalculating(false);
        return;
      }
      setCalculating(false);
    }
    const name = profileData.name.trim();
    if (!name) return;
    const slug = selectedSlug ?? slugify(name);
    if (!slug) { setNotice("Enter a name using letters or numbers."); return; }
    if (!selectedSlug && profiles.some((profile) => profile.slug === slug)) {
      setNotice("A profile with this name already exists.");
      return;
    }
    const profile: Celebrity = { ...profileData, name, slug };
    try {
      let completeProfile = profile;
      if (profile.planetPositions?.length) {
        setCalculating(true);
        setNotice("Saving generated chart images to Firestore…");
        try {
          const version = Date.now();
          const chartImages: { south?: string; north?: string } = {};
          for (const style of ["south", "north"] as const) {
            const response = await fetch(celebrityChartImageUrl({ slug, name, positions: profile.planetPositions, style, includeData: true }));
            if (!response.ok) throw new Error("Could not generate the chart image.");
            const image = await response.blob();
            await saveCelebrityMedia(slug, `kundali-${style}`, image);
            chartImages[style] = celebrityChartImageUrl({ slug, name, positions: profile.planetPositions, style, version });
          }
          completeProfile = { ...profile, chartImages };
        } finally {
          setCalculating(false);
        }
      }
      const next = await celebrityRepository.save(completeProfile);
      setProfiles(next);
      setSelectedSlug(slug);
      setNotice(`Saved ${name}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save this profile. Check Firebase permissions and try again.");
    }
  }

  async function remove(profile: Celebrity) {
    if (!window.confirm(`Delete ${profile.name}'s profile?`)) return;
    try {
      const next = await celebrityRepository.delete(profile.slug);
      setProfiles(next);
      if (selectedSlug === profile.slug) addNew();
      setNotice(`Deleted ${profile.name}.`);
    } catch {
      setNotice("Could not delete this profile.");
    }
  }

  function update(field: "name" | "birthDate" | "birthTime" | "birthPlace" | "sex" | "image", value: string) {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "birthDate" || field === "birthTime" || field === "birthPlace") {
        next.rashi = "";
        next.birthNakshatra = "";
        next.ascendant = "";
        if (field === "birthPlace") {
          next.latitude = undefined;
          next.longitude = undefined;
        }
        next.planetPositions = [];
        next.chartCalculatedAt = "";
        next.chartImages = undefined;
      }
      return next;
    });
  }

  function selectBirthPlace(suggestion: BirthPlaceSuggestion) {
    setForm((current) => ({
      ...current,
      birthPlace: suggestion.name,
      latitude: suggestion.latitude,
      longitude: suggestion.longitude,
      rashi: "",
      birthNakshatra: "",
      ascendant: "",
      planetPositions: [],
      chartCalculatedAt: "",
      chartImages: undefined,
    }));
    setPlaceSuggestions([]);
  }

  async function uploadPortrait(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setNotice("Choose an image file for the portrait.");
      return;
    }
    try {
      const source = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read image."));
        reader.onerror = () => reject(new Error("Could not read image."));
        reader.readAsDataURL(file);
      });
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const loadedImage = new window.Image();
        loadedImage.onload = () => resolve(loadedImage);
        loadedImage.onerror = () => reject(new Error("Could not open image."));
        loadedImage.src = source;
      });
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      const cropX = (image.naturalWidth - side) / 2;
      const cropY = (image.naturalHeight - side) / 2;
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 640;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image processing is not available in this browser.");
      context.drawImage(image, cropX, cropY, side, side, 0, 0, 640, 640);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Could not compress the portrait.")), "image/jpeg", 0.82));
      const slug = selectedSlug ?? (slugify(form.name) || `draft-${Date.now()}`);
      await saveCelebrityMedia(slug, "portrait", blob);
      const imageUrl = `/actor-birth-chart/${slug}/portrait.jpg?v=${Date.now()}`;
      update("image", imageUrl);
      setNotice("Portrait saved in Firestore. Save the profile to attach it.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not process this image.");
    }
  }

  return <main className="learn-admin-page celebrity-admin-page">
    <header className="learn-admin-header"><div><span>SRIPADA · ADMIN</span><h1>Celebrity Kundali</h1><p>Add and maintain celebrity profile details.</p></div><Link href="/vpcb">← Admin home</Link></header>
    <div className="celebrity-admin-layout">
      <aside className="learn-admin-card celebrity-admin-list">
        <div className="celebrity-admin-list-heading"><h2>Profiles <small>{profiles.length}</small></h2><button type="button" onClick={addNew}>＋ Add</button></div>
        <input className="celebrity-admin-search" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Find a celebrity" aria-label="Find a celebrity" />
        <div className="celebrity-admin-items">{shownProfiles.map((profile) => <div className={`celebrity-admin-item ${selectedSlug === profile.slug ? "active" : ""}`} key={profile.slug}>
          <button type="button" className="celebrity-admin-edit" onClick={() => edit(profile)}><b>{profile.name}</b><small>{profile.birthDate || "Birth details not entered"}</small></button>
          <button type="button" className="celebrity-admin-delete" onClick={() => void remove(profile)} aria-label={`Delete ${profile.name}`}>×</button>
        </div>)}{shownProfiles.length === 0 && <p className="celebrity-admin-empty">No profiles match your search.</p>}</div>
      </aside>
      <section className="learn-admin-card celebrity-admin-editor">
        <div className="learn-admin-card-heading"><div><span>{selectedSlug ? "EDIT PROFILE" : "NEW PROFILE"}</span><h2>{form.name || "Celebrity details"}</h2></div></div>
        <form onSubmit={(event) => void save(event)}>
          <label className="learn-admin-field">Celebrity name<input required value={form.name} onChange={(event) => update("name", event.target.value)} placeholder="Full name" /></label>
          <label className="learn-admin-field">Image URL or site path<input value={form.image.startsWith("data:") ? "" : form.image} onChange={(event) => update("image", event.target.value)} placeholder={form.image.startsWith("data:") ? "Uploaded portrait is shown below" : "/celebrities/name.jpg"} /></label>
          <label className="learn-admin-field">Upload portrait<input type="file" accept="image/*" onChange={(event) => void uploadPortrait(event.target.files?.[0])} /><small>Image is center-cropped to square and compressed before saving.</small></label>
          {form.image && <div className="celebrity-admin-photo-preview"><Image src={form.image} alt="Portrait preview" fill unoptimized sizes="112px" /><button type="button" onClick={() => update("image", "")}>Remove portrait</button></div>}
          <div className="celebrity-admin-fields-row">
            <label className="learn-admin-field">Date of birth<input type="date" value={form.birthDate} onChange={(event) => update("birthDate", event.target.value)} /></label>
            <label className="learn-admin-field">Time of birth<input type="time" value={form.birthTime} onChange={(event) => update("birthTime", event.target.value)} /></label>
          </div>
          <div className="celebrity-admin-place-field">
            <label className="learn-admin-field">Place of birth<input autoComplete="off" role="combobox" aria-expanded={placeSuggestions.length > 0} aria-controls="celebrity-birthplace-suggestions" value={form.birthPlace} onChange={(event) => update("birthPlace", event.target.value)} placeholder="Start typing a city or place" /></label>
            {suggestionsLoading && <small className="celebrity-admin-place-status">Finding places…</small>}
            {placeSuggestions.length > 0 && <ul className="celebrity-admin-place-suggestions" id="celebrity-birthplace-suggestions" role="listbox">{placeSuggestions.map((suggestion) => <li key={`${suggestion.latitude},${suggestion.longitude}`}><button type="button" role="option" onClick={() => selectBirthPlace(suggestion)}>{suggestion.name}</button></li>)}</ul>}
          </div>
          <label className="learn-admin-field">Sex<select value={form.sex} onChange={(event) => update("sex", event.target.value)}><option value="">Select</option><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option></select></label>
          <small className="celebrity-admin-chart-note">With date, time, and place entered, chart details are calculated automatically when you save.</small>
          <div className="celebrity-admin-fields-row">
            <label className="learn-admin-field">Rashi<input readOnly value={form.rashi} placeholder="Calculated from Moon position" /></label>
            <label className="learn-admin-field">Birth Nakshatra<input readOnly value={form.birthNakshatra} placeholder="Calculated from Moon position" /></label>
          </div>
          <label className="learn-admin-field">Ascendant<input readOnly value={form.ascendant} placeholder="Calculated from birth time and place" /></label>
          {form.latitude !== undefined && form.longitude !== undefined && <small className="celebrity-admin-coordinates">Birthplace coordinates: {form.latitude.toFixed(4)}, {form.longitude.toFixed(4)}</small>}
          <div className="learn-admin-actions"><button type="submit" disabled={!ready || calculating}>{calculating ? "Calculating…" : "Save profile"}</button><span>{notice}</span></div>
        </form>
      </section>
    </div>
  </main>;
}
