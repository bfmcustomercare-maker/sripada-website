"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { normalizeCelebrityProfile, type Celebrity } from "../../celebrity-charts/celebrity-data";
import { SHOW_CELEBRITY_PORTRAITS } from "../../celebrity-charts/celebrity-data";
import { celebrityRepository } from "../../celebrity-charts/celebrity-repository";
import { calculateBirthChart, geocodeBirthPlace, searchBirthPlaces, type BirthPlaceSuggestion } from "../../celebrity-charts/birth-chart-calculator";
import { celebrityChartImageUrl } from "../../celebrity-charts/chart-image-url";
import { deleteCelebrityCloudinaryAssets, saveCelebrityMedia } from "../../celebrity-charts/celebrity-media-repository";

type CelebrityForm = Omit<Celebrity, "slug">;
type ImportInput = { name: string; birthDate: string; birthTime: string; birthPlace: string; sex: string };
type ImportRow = { input: ImportInput; slug: string; locations: BirthPlaceSuggestion[]; selectedLocation: string; searchQuery: string; showSuggestions: boolean; error?: string };
const emptyForm: CelebrityForm = { name: "", birthDate: "", birthTime: "", birthPlace: "", sex: "", rashi: "", birthNakshatra: "", ascendant: "", image: "", latitude: undefined, longitude: undefined, planetPositions: [], chartCalculatedAt: "", chartImages: undefined };

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function parseImportJson(value: string): unknown {
  // Accept the common trailing-comma formatting mistake while preserving commas inside strings.
  let cleaned = "";
  let inString = false;
  let escaped = false;
  for (let index = 0; index < value.length; index++) {
    const character = value[index];
    if (inString) {
      cleaned += character;
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === '"') inString = false;
      continue;
    }
    if (character === '"') {
      inString = true;
      cleaned += character;
    } else if (character === ",") {
      let next = index + 1;
      while (/\s/.test(value[next] ?? "")) next++;
      if (value[next] !== "]" && value[next] !== "}") cleaned += character;
    } else cleaned += character;
  }
  return JSON.parse(cleaned) as unknown;
}

function importText(record: Record<string, unknown>, keys: string[], label: string) {
  const value = keys.map((key) => record[key]).find((item) => typeof item === "string");
  if (typeof value !== "string" || !value.trim()) throw new Error(`Missing ${label}.`);
  return value.trim();
}

function importOptionalText(record: Record<string, unknown>, keys: string[], label: string) {
  const value = keys.map((key) => record[key]).find((item) => item !== undefined);
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") throw new Error(`${label} must be a string or null.`);
  return value.trim();
}

function locationMatchScore(query: string, candidate: BirthPlaceSuggestion) {
  const candidateName = candidate.name.toLowerCase();
  const parts = query.toLowerCase().split(",").map((part) => part.trim()).filter(Boolean);
  return parts.reduce((score, part) => score + (candidateName.includes(part) ? 2 : 0), 0);
}

function confidentLocationMatch(query: string, locations: BirthPlaceSuggestion[]) {
  const requestedLocality = query.split(",")[0].toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (requestedLocality.length < 3) return undefined;
  return locations.find((location) => {
    const resultLocality = location.name.split(",")[0].toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    return resultLocality === requestedLocality;
  });
}

function normalizedLocationName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function birthplaceLooksLikeCelebrityName(birthPlace: string, celebrityName: string) {
  return normalizedLocationName(birthPlace.split(",")[0]) === normalizedLocationName(celebrityName);
}

export default function CelebrityAdminPage() {
  const [profiles, setProfiles] = useState<Celebrity[]>([]);
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [form, setForm] = useState<CelebrityForm>(emptyForm);
  const [filter, setFilter] = useState("");
  const [notice, setNotice] = useState("Loading celebrity profiles…");
  const [ready, setReady] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [placeSuggestions, setPlaceSuggestions] = useState<BirthPlaceSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importJson, setImportJson] = useState("");
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importNotice, setImportNotice] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const [searchingImportSlug, setSearchingImportSlug] = useState<string | null>(null);
  const [activeImportSearch, setActiveImportSearch] = useState<{ slug: string; query: string; celebrityName: string } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      let repairedCount = 0;
      try {
        repairedCount = await celebrityRepository.repairNamesMatchingBirthplaces();
      } catch {
        // Continue loading; canonical display names are still corrected while reading.
      }
      return celebrityRepository.readAll().then((items) => ({ items, repairedCount }));
    })().then(({ items, repairedCount }) => {
      if (!active) return;
      setProfiles(items);
      setNotice(repairedCount ? `Corrected ${repairedCount} profile name(s) that matched their birthplace.` : "Choose a celebrity to edit or add a profile.");
      setReady(true);
    }).catch(() => {
      setNotice("Could not load saved profiles.");
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const search = activeImportSearch;
    const query = search?.query.trim() ?? "";
    if (!search || query.length < 3) return;
    let active = true;
    const timeout = window.setTimeout(async () => {
      setSearchingImportSlug(search.slug);
      if (birthplaceLooksLikeCelebrityName(query, search.celebrityName)) {
        setImportRows((current) => current.map((row) => row.slug === search.slug ? {
          ...row,
          locations: [],
          selectedLocation: "",
          showSuggestions: true,
          error: "This search matches the celebrity name, not a birthplace. Type the actual city or place of birth.",
        } : row));
        setSearchingImportSlug(null);
        return;
      }
      try {
        let locations = await searchBirthPlaces(query);
        if (!locations.length && query.includes(",")) locations = await searchBirthPlaces(query.split(",")[0].trim());
        locations = locations.filter((location) => normalizedLocationName(location.name.split(",")[0]) !== normalizedLocationName(search.celebrityName));
        locations.sort((a, b) => locationMatchScore(query, b) - locationMatchScore(query, a));
        if (active) setImportRows((current) => current.map((row) => row.slug === search.slug && row.searchQuery === search.query ? {
          ...row,
          locations,
          selectedLocation: "",
          showSuggestions: true,
          error: locations.length ? undefined : `No locations found for “${query}”. Try adding the region or country.`,
        } : row));
      } catch (error) {
        if (active) setImportRows((current) => current.map((row) => row.slug === search.slug && row.searchQuery === search.query ? { ...row, locations: [], selectedLocation: "", showSuggestions: true, error: error instanceof Error ? error.message : "Location search failed." } : row));
      } finally {
        if (active) setSearchingImportSlug((current) => current === search.slug ? null : current);
      }
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(timeout);
      setSearchingImportSlug((current) => current === search.slug ? null : current);
    };
  }, [activeImportSearch]);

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
  const allShownSelected = shownProfiles.length > 0 && shownProfiles.every((profile) => selectedProfiles.includes(profile.slug));

  function toggleProfileSelection(slug: string) {
    setSelectedProfiles((current) => current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]);
  }

  function toggleShownProfiles() {
    setSelectedProfiles((current) => allShownSelected
      ? current.filter((slug) => !shownProfiles.some((profile) => profile.slug === slug))
      : [...new Set([...current, ...shownProfiles.map((profile) => profile.slug)])]);
  }

  async function deleteSelectedProfiles() {
    const selected = profiles.filter((profile) => selectedProfiles.includes(profile.slug));
    if (!selected.length || !window.confirm(`Delete ${selected.length} selected profile${selected.length === 1 ? "" : "s"}?`)) return;
    try {
      const deletedSlugs = selected.map((profile) => profile.slug);
      const cloudinaryFailures: string[] = [];
      for (const profile of selected) {
        try {
          await deleteCelebrityCloudinaryAssets(profile);
        } catch {
          cloudinaryFailures.push(profile.name);
        }
      }
      const next = await celebrityRepository.deleteMany(deletedSlugs);
      setProfiles(next);
      setSelectedProfiles([]);
      if (selectedSlug && deletedSlugs.includes(selectedSlug)) addNew();
      setNotice(cloudinaryFailures.length
        ? `Deleted ${selected.length} profile(s), but Cloudinary cleanup failed for ${cloudinaryFailures.length}. Configure CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to remove those image files.`
        : `Deleted ${selected.length} profile${selected.length === 1 ? "" : "s"} and their Cloudinary images.`);
    } catch (error) {
      setNotice(error instanceof Error ? `Delete stopped: ${error.message}` : "Could not delete the selected profiles.");
    }
  }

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

  async function uploadCelebrityCharts(profile: Celebrity): Promise<Celebrity> {
    // The profile name is the JSON `name` field. If stale UI state ever put
    // the selected place into both fields, recover from the immutable slug
    // before generating/uploading either chart.
    const safeProfile = normalizeCelebrityProfile(profile);
    const chartImages: { south?: string; north?: string } = {};
    for (const style of ["south", "north"] as const) {
      const chartUrl = celebrityChartImageUrl({
        slug: safeProfile.slug,
        name: safeProfile.name,
        positions: safeProfile.planetPositions ?? [],
        style,
        includeData: true,
        version: Date.now(),
      });
      const response = await fetch(chartUrl, { cache: "no-store" });
      if (!response.ok) throw new Error(`Could not generate the ${style} chart for ${safeProfile.name}.`);
      const image = await response.blob();
      chartImages[style] = await saveCelebrityMedia(safeProfile.slug, `kundali-${style}`, image, safeProfile.name);
    }
    return { ...safeProfile, chartImages, chartImageName: safeProfile.name, chartImageVersion: 2 };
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
      setCalculating(true);
      setNotice("Generating and uploading both charts to Cloudinary…");
      const completeProfile = await uploadCelebrityCharts(profile);
      const next = await celebrityRepository.save(completeProfile);
      setProfiles(next);
      setSelectedSlug(slug);
      setNotice(`Saved ${name}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save this profile. Check Firebase permissions and try again.");
    } finally {
      setCalculating(false);
    }
  }

  async function prepareImport() {
    setImportBusy(true);
    setImportNotice("");
    setImportRows([]);
    try {
      const parsed = parseImportJson(importJson);
      if (!Array.isArray(parsed) || parsed.length === 0) throw new Error("Paste a non-empty JSON array of celebrity profiles.");
      const seen = new Set<string>();
      const inputs: ImportInput[] = parsed.map((item, index) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error(`Entry ${index + 1} must be a JSON object.`);
        const record = item as Record<string, unknown>;
        const name = importText(record, ["name"], `name in entry ${index + 1}`);
        const birthDate = importText(record, ["date_of_birth", "dateOfBirth", "birthDate"], `date_of_birth in entry ${index + 1}`);
        const rawTime = importOptionalText(record, ["time_of_birth", "timeOfBirth", "birthTime"], `time_of_birth in entry ${index + 1}`);
        const birthPlace = importText(record, ["place_of_birth", "placeOfBirth", "birthPlace"], `place_of_birth in entry ${index + 1}`);
        const gender = importText(record, ["gender", "sex"], `gender in entry ${index + 1}`);
        const [year, month, day] = birthDate.split("-").map(Number);
        const parsedDate = new Date(Date.UTC(year, month - 1, day));
        if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || parsedDate.getUTCFullYear() !== year || parsedDate.getUTCMonth() !== month - 1 || parsedDate.getUTCDate() !== day) {
          throw new Error(`Entry ${index + 1} has an invalid date_of_birth; use YYYY-MM-DD.`);
        }
        if (rawTime && !/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(rawTime)) {
          throw new Error(`Entry ${index + 1} has an invalid time_of_birth; use HH:mm or HH:mm:ss.`);
        }
        const normalizedGender = gender.toLowerCase();
        if (!["male", "female", "other"].includes(normalizedGender)) throw new Error(`Entry ${index + 1} gender must be Male, Female, or Other.`);
        const slug = slugify(name);
        if (!slug) throw new Error(`Entry ${index + 1} name must contain letters or numbers.`);
        if (seen.has(slug)) throw new Error(`Duplicate celebrity name in JSON: ${name}.`);
        seen.add(slug);
        return { name, birthDate, birthTime: rawTime ? rawTime.slice(0, 5) : "", birthPlace, sex: normalizedGender[0].toUpperCase() + normalizedGender.slice(1) };
      });

      const rows: ImportRow[] = [];
      for (const input of inputs) {
        if (birthplaceLooksLikeCelebrityName(input.birthPlace, input.name)) {
          rows.push({ input, slug: slugify(input.name), locations: [], selectedLocation: "", searchQuery: "", showSuggestions: true, error: "The supplied birthplace is the celebrity's name. Type the actual city or place of birth to find suggestions." });
          continue;
        }
        try {
          let locations = await searchBirthPlaces(input.birthPlace);
          if (!locations.length && input.birthPlace.includes(",")) {
            locations = await searchBirthPlaces(input.birthPlace.split(",")[0].trim());
          }
          locations = locations.filter((location) => normalizedLocationName(location.name.split(",")[0]) !== normalizedLocationName(input.name));
          locations.sort((a, b) => locationMatchScore(input.birthPlace, b) - locationMatchScore(input.birthPlace, a));
          const confidentMatch = confidentLocationMatch(input.birthPlace, locations);
          rows.push({ input, slug: slugify(input.name), locations, selectedLocation: confidentMatch ? `${confidentMatch.latitude},${confidentMatch.longitude}` : "", searchQuery: input.birthPlace, showSuggestions: !confidentMatch, error: !locations.length ? `No location match found for “${input.birthPlace}”. Search for the city or a nearby well-known place.` : confidentMatch ? undefined : "Please choose the correct location from the suggestions." });
        } catch (error) {
          rows.push({ input, slug: slugify(input.name), locations: [], selectedLocation: "", searchQuery: input.birthPlace, showSuggestions: true, error: error instanceof Error ? error.message : "Location search failed." });
        }
      }
      setImportRows(rows);
      const unresolved = rows.filter((row) => row.error).length;
      setImportNotice(unresolved ? `${unresolved} location(s) need correction before importing.` : `Found location matches for ${rows.length} profile(s). Review each match before importing.`);
    } catch (error) {
      setImportNotice(error instanceof Error ? error.message : "Could not read the JSON data.");
    } finally {
      setImportBusy(false);
    }
  }

  async function importProfiles() {
    if (importBusy || !importRows.length || importRows.some((row) => row.error || !row.selectedLocation)) return;
    setImportBusy(true);
    setImportNotice("Calculating charts and importing profiles…");
    try {
      const imported: Celebrity[] = [];
      for (const row of importRows) {
        const location = row.locations.find((item) => `${item.latitude},${item.longitude}` === row.selectedLocation);
        if (!location) throw new Error(`Select a valid location for ${row.input.name}.`);
        const chart = row.input.birthTime
          ? await calculateBirthChart(row.input.birthDate, row.input.birthTime, location)
          : null;
        const profile: Celebrity = {
          slug: row.slug,
          name: row.input.name,
          birthDate: row.input.birthDate,
          birthTime: row.input.birthTime,
          // Persist the selected geocoder result, not the unverified input string.
          birthPlace: location.name,
          sex: row.input.sex,
          image: "",
          ...(chart ?? { latitude: location.latitude, longitude: location.longitude, rashi: "", birthNakshatra: "", ascendant: "", planetPositions: [] }),
          chartCalculatedAt: chart ? new Date().toISOString() : "",
        };

        // Generate and upload both chart formats for every imported profile.
        // When birth time is unknown, the chart is still created with its
        // sign/house framework and celebrity name, without guessed placements.
        imported.push(await uploadCelebrityCharts(profile));
      }
      await celebrityRepository.writeAll(imported.map(normalizeCelebrityProfile));
      setProfiles(await celebrityRepository.readAll());
      const missingTimes = importRows.filter((row) => !row.input.birthTime).length;
      setImportNotice(`Imported ${imported.length} profile(s) with the reviewed locations.${missingTimes ? ` ${missingTimes} profile(s) have no birth time, so chart placements were left blank.` : ""}`);
      setNotice(`Imported ${imported.length} celebrity profile(s).`);
      setImportJson("");
      setImportRows([]);
    } catch (error) {
      setImportNotice(error instanceof Error ? error.message : "Import failed. No profiles were saved.");
    } finally {
      setImportBusy(false);
    }
  }

  async function remove(profile: Celebrity) {
    if (!window.confirm(`Delete ${profile.name}'s profile?`)) return;
    let cloudinaryCleanupFailed = false;
    try {
      try {
        await deleteCelebrityCloudinaryAssets(profile);
      } catch {
        cloudinaryCleanupFailed = true;
      }
      const next = await celebrityRepository.delete(profile.slug);
      setProfiles(next);
      if (selectedSlug === profile.slug) addNew();
      setNotice(cloudinaryCleanupFailed
        ? `Deleted ${profile.name}'s profile. Its Cloudinary image files could not be removed; configure CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to enable cleanup.`
        : `Deleted ${profile.name} and its Cloudinary images.`);
    } catch (error) {
      setNotice(error instanceof Error ? `Delete stopped: ${error.message}` : "Could not delete this profile.");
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
      const imageUrl = await saveCelebrityMedia(slug, "portrait", blob);
      update("image", imageUrl);
      setNotice("Portrait uploaded to Cloudinary. Save the profile to attach it.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not process this image.");
    }
  }

  return <main className="learn-admin-page celebrity-admin-page">
    <header className="learn-admin-header"><div><span>SRIPADA · ADMIN</span><h1>Celebrity Kundali</h1><p>Add and maintain celebrity profile details.</p></div><Link href="/vpcb">← Admin home</Link></header>
    <div className="celebrity-admin-layout">
      <aside className="learn-admin-card celebrity-admin-list">
        <div className="celebrity-admin-list-heading"><h2>Profiles <small>{profiles.length}</small></h2><div className="celebrity-admin-list-actions"><button type="button" className="celebrity-admin-import-open" onClick={() => { setImportOpen(true); setImportNotice(""); }}>Import JSON</button><button type="button" onClick={addNew}>＋ Add</button></div></div>
        <input className="celebrity-admin-search" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Find a celebrity" aria-label="Find a celebrity" />
        <div className="celebrity-admin-bulk-actions"><label><input type="checkbox" checked={allShownSelected} onChange={toggleShownProfiles} disabled={!shownProfiles.length} /> Select all shown</label><button type="button" disabled={!selectedProfiles.length || !ready} onClick={() => void deleteSelectedProfiles()}>Delete selected ({selectedProfiles.length})</button></div>
        <div className="celebrity-admin-items">{shownProfiles.map((profile) => <div className={`celebrity-admin-item ${selectedSlug === profile.slug ? "active" : ""}`} key={profile.slug}>
          <label className="celebrity-admin-select"><input type="checkbox" checked={selectedProfiles.includes(profile.slug)} onChange={() => toggleProfileSelection(profile.slug)} aria-label={`Select ${profile.name}`} /></label>
          <button type="button" className="celebrity-admin-edit" onClick={() => edit(profile)}><b>{profile.name}</b><small>{profile.birthDate || "Birth details not entered"}</small></button>
        </div>)}{shownProfiles.length === 0 && <p className="celebrity-admin-empty">No profiles match your search.</p>}</div>
      </aside>
      <section className="learn-admin-card celebrity-admin-editor">
        <div className="learn-admin-card-heading"><div><span>{selectedSlug ? "EDIT PROFILE" : "NEW PROFILE"}</span><h2>{form.name || "Celebrity details"}</h2></div></div>
        <form onSubmit={(event) => void save(event)}>
          <label className="learn-admin-field">Celebrity name<input required value={form.name} onChange={(event) => update("name", event.target.value)} placeholder="Full name" /></label>
          <label className="learn-admin-field">Image URL or site path<input value={form.image.startsWith("data:") ? "" : form.image} onChange={(event) => update("image", event.target.value)} placeholder={form.image.startsWith("data:") ? "Uploaded portrait is shown below" : "/celebrities/name.jpg"} /></label>
          <label className="learn-admin-field">Upload portrait<input type="file" accept="image/*" onChange={(event) => void uploadPortrait(event.target.files?.[0])} /><small>Image is center-cropped to square and compressed before saving.</small></label>
          {SHOW_CELEBRITY_PORTRAITS && form.image && <div className="celebrity-admin-photo-preview"><Image src={form.image} alt="Portrait preview" fill unoptimized sizes="112px" /><button type="button" onClick={() => update("image", "")}>Remove portrait</button></div>}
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
          <div className="learn-admin-actions"><button type="submit" disabled={!ready || calculating}>{calculating ? "Calculating…" : "Save profile"}</button>{selectedSlug && profiles.some((profile) => profile.slug === selectedSlug) && <button type="button" className="celebrity-admin-delete-profile" disabled={!ready || calculating} onClick={() => { const profile = profiles.find((item) => item.slug === selectedSlug); if (profile) void remove(profile); }}>Delete profile</button>}<span>{notice}</span></div>
        </form>
      </section>
    </div>
    {importOpen && <div className="celebrity-import-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !importBusy) setImportOpen(false); }}>
      <section className="celebrity-import-dialog" role="dialog" aria-modal="true" aria-labelledby="celebrity-import-title">
        <div className="celebrity-import-heading"><div><span>SRIPADA · BULK IMPORT</span><h2 id="celebrity-import-title">Import celebrity profiles</h2></div><button type="button" aria-label="Close import dialog" disabled={importBusy} onClick={() => setImportOpen(false)}>×</button></div>
        <p>Paste a JSON array with name, date_of_birth, place_of_birth, time_of_birth, and gender. Review the matched location for every profile; the selected location supplies the chart coordinates.</p>
        <textarea className="celebrity-import-json" value={importJson} onChange={(event) => { setImportJson(event.target.value); setImportRows([]); setImportNotice(""); }} placeholder={'[\n  {\n    "name": "Prabhas",\n    "date_of_birth": "1979-10-23",\n    "place_of_birth": "Chennai, Tamil Nadu, India",\n    "time_of_birth": "12:00:00",\n    "gender": "Male"\n  }\n]'} aria-label="Celebrity profiles JSON" />
        <div className="celebrity-import-actions"><button type="button" disabled={importBusy || !importJson.trim()} onClick={() => void prepareImport()}>{importBusy && !importRows.length ? "Checking…" : "Check locations"}</button><span>{importNotice}</span></div>
        {importRows.length > 0 && <div className="celebrity-import-review"><h3>Review locations · {importRows.length} profile(s)</h3>{importRows.map((row) => <div className="celebrity-import-location" key={row.slug}>
          <span><b>{row.input.name}</b><small>Birthplace in JSON: {row.input.birthPlace}</small></span>
          <div className="celebrity-import-location-controls">
            <div className="celebrity-import-search"><input aria-label={`Search birthplace for ${row.input.name}`} value={row.searchQuery} onChange={(event) => { const query = event.target.value; setImportRows((current) => current.map((item) => item.slug === row.slug ? { ...item, searchQuery: query, locations: [], selectedLocation: "", showSuggestions: true, error: undefined } : item)); setActiveImportSearch({ slug: row.slug, query, celebrityName: row.input.name }); }} placeholder="Type a city, region, or country" /></div>
            {searchingImportSlug === row.slug && <small className="celebrity-import-search-status">Searching locations…</small>}
            {row.showSuggestions && row.locations.length > 0 && <ul className="celebrity-import-suggestions" aria-label={`Location suggestions for ${row.input.name}`}>{row.locations.map((location) => {
              const value = `${location.latitude},${location.longitude}`;
              const isSelected = row.selectedLocation === value;
              return <li key={value}><button type="button" className={isSelected ? "selected" : ""} onClick={() => setImportRows((current) => current.map((item) => item.slug === row.slug ? { ...item, selectedLocation: value, showSuggestions: false, error: undefined } : item))}><span>{location.name}</span><small>{location.latitude.toFixed(3)}, {location.longitude.toFixed(3)}</small></button></li>;
            })}</ul>}
            {row.selectedLocation && <small className="celebrity-import-selected">Selected: {row.locations.find((location) => `${location.latitude},${location.longitude}` === row.selectedLocation)?.name}</small>}
            {row.error && <small className="celebrity-import-error">{row.error}</small>}
          </div>
        </div>)}
          <div className="celebrity-import-actions"><button type="button" disabled={importBusy || importRows.some((row) => row.error || !row.selectedLocation)} onClick={() => void importProfiles()}>{importBusy ? "Importing…" : `Import ${importRows.length} profile(s)`}</button>{importRows.some((row) => row.error) && <span>Fix the location search errors in the JSON before importing.</span>}</div>
        </div>}
      </section>
    </div>}
  </main>;
}
