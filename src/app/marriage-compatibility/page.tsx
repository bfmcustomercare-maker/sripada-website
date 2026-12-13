"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import SiteHeader from "../site-header";
import { calculateBirthChart, preloadBirthChartEngine, searchBirthPlaces, type BirthPlaceSuggestion } from "../celebrity-charts/birth-chart-calculator";
import { calculateMatch, rashis, type MatchPerson } from "./matching";
import { MatchResults } from "./match-results";
import { readBrowserStorage, writeBrowserStorage } from "../../lib/browser-storage";
import "./marriage-compatibility.css";

type PersonForm = { name: string; date: string; time: string; place: string; selected: BirthPlaceSuggestion | null };
const defaultCoordinates = { name: "Hyderabad, Telangana, India", latitude: 17.385, longitude: 78.4867 };
const emptyPerson = (): PersonForm => ({ name: "", date: "", time: "06:00", place: defaultCoordinates.name, selected: defaultCoordinates });

function PersonFields({ kind, person, onChange }: { kind: "groom" | "bride"; person: PersonForm; onChange: (next: PersonForm) => void }) {
  const [suggestions, setSuggestions] = useState<BirthPlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);
  const isBride = kind === "bride";
  const updatePlace = async (value: string) => {
    onChange({ ...person, place: value, selected: null });
    setError("");
    const id = ++requestId.current;
    if (value.trim().length < 3) { setSuggestions([]); return; }
    setSearching(true);
    try { const results = await searchBirthPlaces(value); if (id === requestId.current) setSuggestions(results); }
    catch { if (id === requestId.current) setError("Could not load location suggestions. Try a city and country."); }
    finally { if (id === requestId.current) setSearching(false); }
  };
  return <section className="marriage-person-card">
    <div className="marriage-person-heading"><Image src={isBride ? "/marriage/bride.png" : "/marriage/groom.png"} alt="" width={54} height={54} /><div><h2>{isBride ? "Bride" : "Groom"}</h2></div></div>
    <label className="marriage-field"><span>Name</span><input value={person.name} onChange={(e) => onChange({ ...person, name: e.target.value })} placeholder={`Enter ${kind}'s name`} autoComplete="name" /></label>
    <div className="marriage-field-pair"><label className="marriage-field"><span>Date of birth</span><input type="date" value={person.date} onChange={(e) => onChange({ ...person, date: e.target.value })} /></label><label className="marriage-field"><span>Time of birth</span><input type="time" value={person.time} onChange={(e) => onChange({ ...person, time: e.target.value })} /></label></div>
    <div className="marriage-field marriage-place-field"><label htmlFor={`${kind}-place`}>Place of birth</label><input id={`${kind}-place`} value={person.place} onChange={(e) => void updatePlace(e.target.value)} placeholder="Search a city" autoComplete="off" aria-autocomplete="list" />
      {searching && <small className="marriage-place-status">Searching locations…</small>}{error && <small className="marriage-place-error">{error}</small>}
      {suggestions.length > 0 && <div className="marriage-place-options" role="listbox">{suggestions.map((place) => <button type="button" role="option" key={`${place.name}-${place.latitude}`} onClick={() => { requestId.current++; onChange({ ...person, place: place.name, selected: place }); setSuggestions([]); }}><span>⌖</span>{place.name}</button>)}</div>}
      {person.selected && <small className="marriage-place-selected">Location selected</small>}
    </div>
  </section>;
}

export default function MarriageCompatibilityPage() {
  const router = useRouter();
  const [groom, setGroom] = useState<PersonForm>(emptyPerson);
  const [bride, setBride] = useState<PersonForm>(emptyPerson);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      const saved = readBrowserStorage("session", "marriage-compatibility-form");
      if (saved) {
        const value = JSON.parse(saved) as { groom?: PersonForm; bride?: PersonForm };
        if (value.groom) setGroom(value.groom);
        if (value.bride) setBride(value.bride);
      }
    } catch { /* Ignore malformed session data and show the blank form. */ }
  }, []);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError("");
    if (!groom.date || !bride.date) { setError("Enter both birth dates to calculate compatibility."); return; }
    if (!groom.selected || !bride.selected) { setError("Choose a birthplace from the location suggestions for both people."); return; }
    setBusy(true);
    try {
      const [groomChart, brideChart] = await Promise.all([calculateBirthChart(groom.date, groom.time, groom.selected), calculateBirthChart(bride.date, bride.time, bride.selected)]);
      const gm = groomChart.planetPositions.find((p) => p.name === "Moon"), bm = brideChart.planetPositions.find((p) => p.name === "Moon");
      if (!gm || !bm) throw new Error("The Moon position could not be calculated. Check the birth details and try again.");
      const person = (name: string, moon: NonNullable<typeof gm>, defaultName: string): MatchPerson => ({ name: name.trim() || defaultName, nakshatraIdx: Math.floor(moon.longitude / (360 / 27)), rashiIdx: rashis.indexOf(moon.rashi), pada: moon.pada });
      const match = calculateMatch(person(groom.name, gm, "Groom"), person(bride.name, bm, "Bride"));
      const formSaved = writeBrowserStorage("session", "marriage-compatibility-form", JSON.stringify({ groom, bride }));
      const resultSaved = writeBrowserStorage("session", "marriage-compatibility-result", JSON.stringify(match));
      if (!formSaved || !resultSaved) throw new Error("Your browser is blocking session storage, so the match result cannot be opened. Please enable storage and try again.");
      router.push("/marriage-compatibility/result");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to calculate compatibility. Please try again."); }
    finally { setBusy(false); }
  };
  const prepareMatch = () => {
    router.prefetch("/marriage-compatibility/result");
    void preloadBirthChartEngine().catch(() => {});
  };
  return <main className="marriage-page"><SiteHeader /><div className="marriage-shell"><h1 className="marriage-form-title">Marriage Compatibility</h1>
    <form className="marriage-form" onSubmit={submit}><div className="marriage-people-grid"><PersonFields kind="groom" person={groom} onChange={setGroom} /><PersonFields kind="bride" person={bride} onChange={setBride} /></div>{error && <p className="marriage-form-error" role="alert">{error}</p>}<button className="marriage-submit" type="submit" disabled={busy} onPointerEnter={prepareMatch} onFocus={prepareMatch}>{busy ? "Calculating match…" : "View Match"}<span>→</span></button><p className="marriage-disclaimer">Compatibility results are traditional astrological guidance and should not be the only basis for a relationship decision.</p></form>
  </div></main>;
}
