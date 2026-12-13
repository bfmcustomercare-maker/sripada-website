"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { preloadBirthChartEngine, searchBirthPlaces, type BirthPlaceSuggestion } from "./celebrity-charts/birth-chart-calculator";
import { readBrowserStorage, writeBrowserStorage } from "../lib/browser-storage";

type Profile = { name: string; gender: string; date: string; time: string; place: string };

export default function HomeBirthForm() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile>({ name: "", gender: "Male", date: "1995-06-15", time: "06:00", place: "" });
  const [suggestions, setSuggestions] = useState<BirthPlaceSuggestion[]>([]);
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [formRestored, setFormRestored] = useState(false);

  useEffect(() => {
    try {
      const saved = readBrowserStorage("local", "sripada-birth-form");
      if (saved) {
        const data = JSON.parse(saved) as { profile?: Profile; coordinates?: { latitude: number; longitude: number } | null };
        if (data.profile) setProfile(data.profile);
        setCoordinates(data.coordinates ?? null);
      }
    } catch {
      // Ignore malformed stored data; persistence is optional.
    } finally {
      setFormRestored(true);
    }
  }, []);

  useEffect(() => {
    if (!formRestored) return;
    writeBrowserStorage("local", "sripada-birth-form", JSON.stringify({ profile, coordinates }));
  }, [formRestored, profile, coordinates]);

  async function searchPlace(value: string) {
    setProfile((current) => ({ ...current, place: value }));
    setCoordinates(null);
    setError("");
    if (value.trim().length < 3) { setSuggestions([]); return; }
    try { setSuggestions(await searchBirthPlaces(value)); } catch { setSuggestions([]); setError("Could not load location suggestions. Please try again."); }
  }

  function prepareChart() {
    router.prefetch("/birth-chart?generate=1");
    void preloadBirthChartEngine().catch(() => {});
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!coordinates) { setError("Select your birthplace from the location suggestions."); return; }
    setError("");
    setBusy(true);
    if (!writeBrowserStorage("session", "sripada-home-birth-profile", JSON.stringify({ ...profile, selectedCoordinates: coordinates }))) {
      setBusy(false);
      setError("Your browser is blocking session storage. Please allow storage to continue.");
      return;
    }
    router.push("/birth-chart?generate=1");
  }

  return <section className="home-form-card" id="home-birth-form" aria-labelledby="home-birth-form-title">
    <div className="home-form-heading"><div><div className="home-eyebrow">YOUR PERSONAL CHART</div><h2 id="home-birth-form-title">Birth details</h2></div></div>
    <p className="home-form-description">Enter the details from your time and place of birth.</p>
    <form className="birth-form" onSubmit={submit}>
      <label className="field-label">Name<input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} placeholder="Enter name" autoComplete="name" /></label>
      <div className="gender-row"><span className="field-title">Gender:</span><div className="gender-options">{["Male", "Female"].map((gender) => <button type="button" key={gender} className={`gender-chip ${profile.gender === gender ? "selected" : ""}`} onClick={() => setProfile({ ...profile, gender })}>{gender}</button>)}</div></div>
      <label className="field-label">Enter birth date<input type="date" required value={profile.date} onChange={(event) => setProfile({ ...profile, date: event.target.value })} /></label>
      <label className="field-label">Time<input type="time" required value={profile.time} onChange={(event) => setProfile({ ...profile, time: event.target.value })} /></label>
      <label className="field-label place-field">Birth Place<input required value={profile.place} onChange={(event) => void searchPlace(event.target.value)} placeholder="Search and select a place" autoComplete="off" />{suggestions.length > 0 && <div className="suggestions">{suggestions.map((place) => <button type="button" key={place.name} onClick={() => { setProfile({ ...profile, place: place.name }); setCoordinates({ latitude: place.latitude, longitude: place.longitude }); setSuggestions([]); setError(""); }}>{place.name}</button>)}</div>}</label>
      {error && <p role="alert" style={{ margin: 0, color: "#b70003", fontSize: 13 }}>{error}</p>}
      <button className="submit-button" type="submit" disabled={busy} onPointerEnter={prepareChart} onFocus={prepareChart}>{busy ? "Opening your chart…" : "View Birth Chart"}</button>
    </form>
  </section>;
}
