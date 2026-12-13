"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import SiteHeader from "../site-header";
import { calculateBirthChart, searchBirthPlaces, type BirthChartSummary, type BirthPlaceSuggestion } from "../celebrity-charts/birth-chart-calculator";
import CelebrityKundali from "../celebrity-charts/celebrity-kundali";
import { readBrowserStorage, removeBrowserStorage, writeBrowserStorage } from "../../lib/browser-storage";

const tabs = ["Birth Chart", "Raja Yogas", "Vimshottari Dasha", "D9 Navamsa", "D10 Dasamsa", "Divisional Chart", "Shadbala", "Nakshatra Info", "Doshas", "Panchang"];
const unlockedTabs = new Set([2, 3, 4, 7]);
const signNames = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const nakshatraNames = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Moola", "Purvashadha", "Uttarashadha", "Shravana", "Dhanishtha", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
const nakshatraLordNames = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
const dashaSequence = [{ name: "Ketu", years: 7 }, { name: "Venus", years: 20 }, { name: "Sun", years: 6 }, { name: "Moon", years: 10 }, { name: "Mars", years: 7 }, { name: "Rahu", years: 18 }, { name: "Jupiter", years: 16 }, { name: "Saturn", years: 19 }, { name: "Mercury", years: 17 }];
type Profile = { name: string; gender: string; date: string; time: string; place: string };
type DashaPeriod = { lord: string; start: Date; end: Date; sub: DashaPeriod[] };
const nakshatraSyllables = ["Chu Che Cho La", "Li Lu Le Lo", "A I U E", "O Va Vi Vu", "Ve Vo Ka Ki", "Ku Gha Ng Chha", "Ke Ko Ha Hi", "Hu He Ho Da", "Di Du De Do", "Ma Mi Mu Me", "Mo Ta Ti Tu", "Te To Pa Pi", "Pu Sha Na Tha", "Pe Po Ra Ri", "Ru Re Ro Ta", "Ti Tu Te To", "Na Ni Nu Ne", "No Ya Yi Yu", "Ye Yo Bha Bhi", "Bhu Dha Pha Dha", "Bhe Bho Ja Ji", "Ju Je Jo Khi", "Ga Gi Gu Ge", "Go Sa Si Su", "Se So Da Di", "Du Tha Jha Da", "De Do Cha Chi"].map((row) => row.split(" "));

function divisionalLongitude(longitude: number, division: 9 | 10) {
  const sign = Math.floor(longitude / 30) % 12;
  const degree = longitude - sign * 30;
  const partSize = 30 / division;
  const part = Math.min(division - 1, Math.floor(degree / partSize));
  const oddSign = sign % 2 === 0;
  const start = division === 9 ? [0, 9, 6, 3][sign % 4] : (sign + (oddSign ? 0 : 8)) % 12;
  const divisionalSign = (start + part) % 12;
  return divisionalSign * 30 + (degree % partSize) * division;
}

function formatDashaDate(date: Date) {
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
}

function VimshottariSection({ chart, profile }: { chart: BirthChartSummary; profile: Profile }) {
  const moon = chart.planetPositions.find((position) => position.name === "Moon");
  if (!moon) return <section className="birth-unlocked-section"><h2>Vimshottari Dasha</h2><p>Moon position is not available for this calculation.</p></section>;
  const nakshatraSpan = 360 / 27;
  const nakshatraIndex = Math.floor(moon.longitude / nakshatraSpan) % 27;
  const firstLordIndex = nakshatraIndex % 9;
  const elapsed = (moon.longitude - nakshatraIndex * nakshatraSpan) / nakshatraSpan;
  const [year, month, day] = profile.date.split("-").map(Number);
  const [hour, minute] = profile.time.split(":").map(Number);
  const birth = new Date(year, month - 1, day, hour, minute).getTime();
  const dayMs = 86400000;
  let cursor = birth;
  const periods: DashaPeriod[] = dashaSequence.map((_, cycle) => {
    const lordIndex = (firstLordIndex + cycle) % 9;
    const lord = dashaSequence[lordIndex];
    const years = cycle === 0 ? lord.years * (1 - elapsed) : lord.years;
    const start = cursor;
    const end = start + years * 365.25 * dayMs;
    cursor = end;
    let antaraCursor = start;
    const antaras = dashaSequence.map((__, antarCycle) => {
      const antarIndex = (lordIndex + antarCycle) % 9;
      const antaraLord = dashaSequence[antarIndex];
      const antaraEnd = antarCycle === 8 ? end : antaraCursor + years * antaraLord.years / 120 * 365.25 * dayMs;
      const antaraDuration = antaraEnd - antaraCursor;
      let pratyantaraCursor = antaraCursor;
      const pratyantaras = dashaSequence.map((___, pratyCycle) => {
        const pratyLord = dashaSequence[(antarIndex + pratyCycle) % 9];
        const pratyEnd = pratyCycle === 8 ? antaraEnd : pratyantaraCursor + antaraDuration * pratyLord.years / 120;
        const item = { lord: pratyLord.name, start: new Date(pratyantaraCursor), end: new Date(pratyEnd), sub: [] };
        pratyantaraCursor = pratyEnd;
        return item;
      });
      const item = { lord: antaraLord.name, start: new Date(antaraCursor), end: new Date(antaraEnd), sub: pratyantaras };
      antaraCursor = antaraEnd;
      return item;
    });
    return { lord: lord.name, start: new Date(start), end: new Date(end), sub: antaras };
  });
  return <section className="birth-unlocked-section"><h2>Vimshottari Dasha</h2><p className="birth-dasha-trail">Mahadasha → Antardasha → Pratyantardasha</p>{periods.map((period) => <DashaTile key={`${period.lord}-${period.start.getTime()}`} period={period} />)}</section>;
}

function DashaTile({ period, level = 0 }: { period: DashaPeriod; level?: number }) {
  const [expanded, setExpanded] = useState(false);
  const now = Date.now();
  const active = now >= period.start.getTime() && now < period.end.getTime();
  const durationText = (start: Date, end: Date) => {
    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();
    if (days < 0) { months -= 1; days += new Date(end.getFullYear(), end.getMonth(), 0).getDate(); }
    if (months < 0) { years -= 1; months += 12; }
    return `${years}y ${months}m ${days}d`;
  };
  return <div className={`birth-dasha-tile level-${level} ${active ? "active" : ""}`}>
    <button className="birth-dasha-heading" type="button" onClick={() => setExpanded((value) => !value)}>
      {level === 0 && <span className="birth-dasha-badge">{period.lord.slice(0, 2)}</span>}
      {active && level > 0 && <i className="birth-dasha-active-bar" />}
      <span className="birth-dasha-info"><b>{period.lord}</b><small>{durationText(period.start, period.end)}{active && <em>Current</em>}</small></span>
      <span className="birth-dasha-range"><b>{formatDashaDate(period.start)} - {formatDashaDate(period.end)}</b><small>{level === 0 ? "Antardasha" : level === 1 ? "Pratyantardasha" : "Period"}　{expanded ? "⌃" : "⌄"}</small></span>
    </button>
    {expanded && period.sub.length > 0 && <div className="birth-dasha-sub"><strong>{level === 0 ? "Antardasha" : "Pratyantardasha"}</strong>{period.sub.map((sub) => <DashaTile key={`${sub.lord}-${sub.start.getTime()}`} period={sub} level={level + 1} />)}</div>}
  </div>;
}

function DivisionalSection({ chart, division }: { chart: BirthChartSummary; division: 9 | 10 }) {
  const title = division === 9 ? "D9 Navamsa" : "D10 Dasamsa";
  const transformed = chart.planetPositions.map((position) => {
    const longitude = divisionalLongitude(position.longitude, division);
    const sign = Math.floor(longitude / 30) % 12;
    const degree = longitude - sign * 30;
    const nakIndex = Math.floor(longitude / (360 / 27)) % 27;
    return { ...position, longitude, rashi: signNames[sign], degree: `${degree.toFixed(2)}°`, nakshatra: nakshatraNames[nakIndex], pada: Math.floor((longitude % (360 / 27)) / (360 / 108)) + 1 };
  });
  return <section className="birth-unlocked-section"><h2>{title}</h2><p>Planetary placements in the {title} chart.</p><CelebrityKundali name={title} slug="birth-chart" positions={transformed} renderImages={false} /></section>;
}

function NakshatraInfoSection({ chart }: { chart: BirthChartSummary }) {
  const moon = chart.planetPositions.find((position) => position.name === "Moon");
  if (!moon) return null;
  const index = Math.floor(moon.longitude / (360 / 27)) % 27;
  const syllables = nakshatraSyllables[index];
  const pada = moon.pada - 1;
  return <section className="birth-unlocked-section"><h2>Nakshatra Info</h2>
    <div className="birth-nakshatra-summary"><div><span>Nakshatra</span><b>{moon.nakshatra}</b></div><div><span>Pada</span><b>{moon.pada}</b></div><div><span>Nakshatra lord</span><b>{nakshatraLordNames[index % 9]}</b></div></div>
    <h3 className="birth-subheading">Name suggestion letters</h3>
    <div className="birth-syllable-card"><div className="birth-syllable-grid">{syllables.map((syllable, i) => <div key={syllable} className={i === pada ? "selected" : ""}><small>Pada {i + 1}</small><b>{syllable}</b>{i === pada && <em>Your Pada</em>}</div>)}</div><p>✦　Your name should start with “{syllables[pada]}”.</p></div>
    <h3 className="birth-subheading">Planetary Nakshatra placements</h3>
    <div className="birth-section-table-wrap"><table className="birth-section-table"><thead><tr><th>Graha</th><th>Nakshatra</th><th>Lord</th><th>Pada</th></tr></thead><tbody>{chart.planetPositions.map((position) => {
      const nakIndex = Math.floor(position.longitude / (360 / 27)) % 27;
      return <tr key={position.name}><td>{position.name}</td><td>{position.nakshatra}</td><td>{nakshatraLordNames[nakIndex % 9]}</td><td>{position.pada}</td></tr>;
    })}</tbody></table></div>
  </section>;
}

export default function Home() {
  const [profile, setProfile] = useState<Profile>({ name: "", gender: "Male", date: "1995-06-15", time: "06:00", place: "" });
  const [result, setResult] = useState<Profile | null>(null);
  const [tab, setTab] = useState(0);
  const [showUnlockBanner, setShowUnlockBanner] = useState(false);
  const [shakingTab, setShakingTab] = useState<number | null>(null);
  const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [busy, setBusy] = useState(false);
  const [placeSuggestions, setPlaceSuggestions] = useState<BirthPlaceSuggestion[]>([]);
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);
  const [chartResult, setChartResult] = useState<BirthChartSummary | null>(null);
  const [error, setError] = useState("");
  const [formRestored, setFormRestored] = useState(false);
  const [routeReady, setRouteReady] = useState(false);

  useEffect(() => {
    try {
      const saved = readBrowserStorage("local", "sripada-birth-form");
      if (saved) {
        const data = JSON.parse(saved) as { profile?: Profile; coordinates?: { latitude: number; longitude: number } | null };
        if (data.profile) setProfile(data.profile);
        setCoordinates(data.coordinates ?? null);
      }
    } catch { removeBrowserStorage("local", "sripada-birth-form"); }
    setFormRestored(true);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const homeBirthData = params.get("generate") === "1"
      ? readBrowserStorage("session", "sripada-home-birth-profile")
      : null;
    if (params.get("generate") !== "1" || !homeBirthData) {
      if (params.get("generate") === "1") window.history.replaceState(null, "", window.location.pathname);
      const savedChart = readBrowserStorage("local", "sripada-birth-chart-request");
      const savedForm = readBrowserStorage("local", "sripada-birth-form");
      if (!savedChart && !savedForm) {
        setRouteReady(true);
        return;
      }
      try {
        const saved = savedChart
          ? JSON.parse(savedChart) as { profile: Profile; coordinates: { latitude: number; longitude: number } }
          : JSON.parse(savedForm!) as { profile?: Profile; coordinates?: { latitude: number; longitude: number } | null };
        if (!saved.profile || !saved.coordinates || !saved.profile.date || !saved.profile.time || !saved.profile.place) {
          setRouteReady(true);
          return;
        }
        writeBrowserStorage("local", "sripada-birth-chart-request", JSON.stringify({ profile: saved.profile, coordinates: saved.coordinates }));
        setProfile(saved.profile);
        setCoordinates(saved.coordinates);
        setResult(saved.profile);
        setBusy(true);
        setRouteReady(true);
        let active = true;
        void calculateBirthChart(saved.profile.date, saved.profile.time, saved.coordinates)
          .then((chart) => { if (active) setChartResult(chart); })
          .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Could not calculate this birth chart."); })
          .finally(() => { if (active) setBusy(false); });
        return () => { active = false; };
      } catch {
        removeBrowserStorage("local", "sripada-birth-chart-request");
        setRouteReady(true);
      }
      return;
    }
    try {
      const savedProfile = JSON.parse(homeBirthData) as Profile & { selectedCoordinates?: { latitude: number; longitude: number } };
      const { selectedCoordinates, ...homeProfile } = savedProfile;
      setProfile(homeProfile);
      setResult(homeProfile);
      setRouteReady(true);
      setBusy(true);
      let active = true;
      void (async () => {
        try {
          const place = selectedCoordinates ?? (await searchBirthPlaces(homeProfile.place))[0];
          if (!place) throw new Error("Select a birthplace from the location suggestions.");
          writeBrowserStorage("local", "sripada-birth-chart-request", JSON.stringify({ profile: homeProfile, coordinates: place }));
          const calculated = await calculateBirthChart(homeProfile.date, homeProfile.time, place);
          if (active) {
            setCoordinates(place);
            setChartResult(calculated);
            setResult(homeProfile);
            removeBrowserStorage("session", "sripada-home-birth-profile");
          }
        } catch (cause) {
          if (active) setError(cause instanceof Error ? cause.message : "Could not calculate this birth chart.");
        } finally {
          if (active) setBusy(false);
        }
      })();
      return () => { active = false; };
    } catch {
      removeBrowserStorage("session", "sripada-home-birth-profile");
      setRouteReady(true);
    }
  }, []);

  useEffect(() => {
    if (!formRestored) return;
    writeBrowserStorage("local", "sripada-birth-form", JSON.stringify({ profile, coordinates }));
  }, [formRestored, profile, coordinates]);

  async function searchPlace(value: string) {
    setProfile((p) => ({ ...p, place: value }));
    setCoordinates(null);
    setError("");
    if (value.trim().length < 3) { setPlaceSuggestions([]); return; }
    try { setPlaceSuggestions(await searchBirthPlaces(value)); } catch { setPlaceSuggestions([]); setError("Could not load location suggestions. Please try again."); }
  }

  async function generate(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResult(profile);
    setTab(0);
    setShowUnlockBanner(false);
    try {
      if (!coordinates) throw new Error("Select your birthplace from the location suggestions.");
      writeBrowserStorage("local", "sripada-birth-chart-request", JSON.stringify({ profile, coordinates }));
      const computed = await calculateBirthChart(profile.date, profile.time, coordinates);
      setChartResult(computed);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not calculate this birth chart."); }
    finally { setBusy(false); }
  }

  function reset() { removeBrowserStorage("local", "sripada-birth-chart-request"); setResult(null); setChartResult(null); setError(""); setTab(0); setShowUnlockBanner(false); window.scrollTo({ top: 0, behavior: "smooth" }); }

  function selectTab(index: number) {
    setTab(index);
    const locked = index > 0 && !unlockedTabs.has(index);
    setShowUnlockBanner(locked);
    if (!locked) return;
    if (shakeTimer.current) clearTimeout(shakeTimer.current);
    setShakingTab(null);
    requestAnimationFrame(() => setShakingTab(index));
    shakeTimer.current = setTimeout(() => setShakingTab(null), 550);
  }

  return <main>
    <SiteHeader />
    {!routeReady ? <section className="results-page"><p className="celebrity-chart-note">Loading birth details…</p></section> : !result ? <section className="form-screen" id="birth-form">
      <div className="form-wrap">
        <form onSubmit={generate} className="birth-form">
        <label className="field-label">Name<input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} placeholder="Enter name" autoComplete="name"/></label>
        <div className="gender-row"><span className="field-title">Gender:</span><div className="gender-options">{["Male", "Female"].map((g) => <button type="button" key={g} className={`gender-chip ${profile.gender === g ? "selected" : ""}`} onClick={() => setProfile({ ...profile, gender: g })}>{g}</button>)}</div></div>
        <label className="field-label">Enter birth date<input type="date" required value={profile.date} onChange={(e) => setProfile({ ...profile, date: e.target.value })}/></label>
        <label className="field-label">Time<input type="time" required value={profile.time} onChange={(e) => setProfile({ ...profile, time: e.target.value })}/></label>
        <label className="field-label place-field">Birth Place<input required value={profile.place} onChange={(e) => void searchPlace(e.target.value)} placeholder="Enter birth place" autoComplete="off"/><span className="pin">⌖</span>{placeSuggestions.length > 0 && <div className="suggestions">{placeSuggestions.map((place) => <button type="button" key={place.name} onClick={() => { setProfile({ ...profile, place: place.name }); setCoordinates({ latitude: place.latitude, longitude: place.longitude }); setPlaceSuggestions([]); }}>{place.name}</button>)}</div>}</label>
        {error && <p role="alert" className="birth-chart-error">{error}</p>}
        <button className="submit-button" type="submit" disabled={busy}>{busy ? "Calculating…" : "View Birth Chart"}</button>
        </form></div>
    </section> : <section className="results-page">
      <div className="profile-banner"><strong>{result.name || "Birth Details"}</strong><span className="birth-pill">{new Date(`${result.date}T00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })} &nbsp; {result.time}</span><div className="profile-place">📍 &nbsp;{result.place.split(",")[0]} &nbsp; | &nbsp; {result.gender}</div></div>
      <div className="result-tabs">{tabs.map((label, i) => <button key={label} onClick={() => selectTab(i)} className={`${tab === i ? "active" : ""} ${tab === i && i > 0 && !unlockedTabs.has(i) ? "locked-active" : ""} ${shakingTab === i ? "shake" : ""}`}>{label}</button>)}</div>
      <div className="result-content">{showUnlockBanner && <aside className="birth-unlock-banner" role="status"><div><b>Unlock all sections for free</b><p><span>Download the Sripada app to explore every birth chart section.</span></p></div><a href="https://play.google.com/store/apps/details?id=com.sripada.panchangam" target="_blank" rel="noopener noreferrer">Get the app <svg className="external-arrow-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 12 12 4M5 4h7v7" /></svg></a></aside>}{tab === 0 && <>{error && <p role="alert" className="birth-chart-error">{error}</p>}{busy && !chartResult ? <p className="celebrity-chart-note">Calculating your birth chart…</p> : chartResult && <><div className="celebrity-chart-summary"><div><span>Ascendant</span><b>{chartResult.ascendant}</b></div><div><span>Moon Sign</span><b>{chartResult.rashi}</b></div><div><span>Nakshatra</span><b>{chartResult.birthNakshatra}</b></div></div>
      <section className="celebrity-kundali-card"><CelebrityKundali name={result.name || "Birth Chart"} slug="birth-chart" positions={chartResult.planetPositions} renderImages={false} /></section></>}</>}
      {chartResult && tab === 2 && <VimshottariSection chart={chartResult} profile={result} />}
      {chartResult && tab === 3 && <DivisionalSection chart={chartResult} division={9} />}
      {chartResult && tab === 4 && <DivisionalSection chart={chartResult} division={10} />}
      {chartResult && tab === 7 && <NakshatraInfoSection chart={chartResult} />}
      </div>
    </section>}
  </main>;
}
