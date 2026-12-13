"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { PlanetPlacement } from "./birth-chart-calculator";
import { celebrities, SHOW_CELEBRITY_PORTRAITS } from "./celebrity-data";
import { celebrityDetailUrl } from "./celebrity-detail-url";

const signs = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const southOrder = [11, 0, 1, 2, 10, 3, 9, 4, 8, 7, 6, 5];
const southPositions: Record<number, [number, number]> = { 11: [1, 1], 0: [1, 2], 1: [1, 3], 2: [1, 4], 10: [2, 1], 3: [2, 4], 9: [3, 1], 4: [3, 4], 8: [4, 1], 7: [4, 2], 6: [4, 3], 5: [4, 4] };
const northCentres = [[50, 25], [25, 8.3], [8.3, 25], [25, 50], [8.3, 75], [25, 91.7], [50, 75], [75, 91.7], [91.7, 75], [75, 50], [91.7, 25], [75, 8.3]];
const northSizes = [[32, 28], [24, 14], [14, 24], [32, 28], [14, 24], [24, 14], [32, 28], [24, 14], [14, 24], [32, 28], [14, 24], [24, 14]];
const planets = ["Ascendant", "Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
const positionColumns = ["Graha", "Rashi", "Rasi degree", "Degree", "Nakshatra", "Rashi lord", "Nakshatra lord", "Pada"];
const southCells: Array<[number, number, number]> = [
  [0, 0, 11], [1, 0, 0], [2, 0, 1], [3, 0, 2], [0, 1, 10], [3, 1, 3],
  [0, 2, 9], [3, 2, 4], [0, 3, 8], [1, 3, 7], [2, 3, 6], [3, 3, 5],
];
const grahaShortNames: Record<string, string> = { Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke" };
const vimshottariLords = [{ name: "Ketu", years: 7 }, { name: "Venus", years: 20 }, { name: "Sun", years: 6 }, { name: "Moon", years: 10 }, { name: "Mars", years: 7 }, { name: "Rahu", years: 18 }, { name: "Jupiter", years: 16 }, { name: "Saturn", years: 19 }, { name: "Mercury", years: 17 }];

type DashaPeriod = { lord: string; start: Date; end: Date; sub: DashaPeriod[] };

function dashaDate(date: Date) {
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
}

function CelebrityVimshottari({ moonLongitude, birthDate, birthTime }: { moonLongitude: number; birthDate: string; birthTime: string }) {
  const [year, month, day] = birthDate.split("-").map(Number);
  const [hour, minute] = (birthTime || "00:00").split(":").map(Number);
  if (![year, month, day, hour, minute].every(Number.isFinite)) return null;
  const span = 360 / 27;
  const nakIndex = Math.floor(moonLongitude / span) % 27;
  const firstLord = nakIndex % 9;
  const elapsed = (moonLongitude - nakIndex * span) / span;
  const dayMs = 86400000;
  let cursor = new Date(year, month - 1, day, hour, minute).getTime();
  const periods: DashaPeriod[] = vimshottariLords.map((_, cycle) => {
    const mahaIndex = (firstLord + cycle) % 9;
    const mahaLord = vimshottariLords[mahaIndex];
    const mahaYears = cycle === 0 ? mahaLord.years * (1 - elapsed) : mahaLord.years;
    const start = cursor;
    const end = start + mahaYears * 365.25 * dayMs;
    cursor = end;
    let antaraCursor = start;
    const antaras = vimshottariLords.map((__, antaraCycle) => {
      const antaraIndex = (mahaIndex + antaraCycle) % 9;
      const antaraLord = vimshottariLords[antaraIndex];
      const antaraEnd = antaraCycle === 8 ? end : antaraCursor + mahaYears * antaraLord.years / 120 * 365.25 * dayMs;
      const antaraDuration = antaraEnd - antaraCursor;
      let pratyCursor = antaraCursor;
      const pratyantaras = vimshottariLords.map((___, pratyCycle) => {
        const pratyLord = vimshottariLords[(antaraIndex + pratyCycle) % 9];
        const pratyEnd = pratyCycle === 8 ? antaraEnd : pratyCursor + antaraDuration * pratyLord.years / 120;
        const item = { lord: pratyLord.name, start: new Date(pratyCursor), end: new Date(pratyEnd), sub: [] };
        pratyCursor = pratyEnd;
        return item;
      });
      const item = { lord: antaraLord.name, start: new Date(antaraCursor), end: new Date(antaraEnd), sub: pratyantaras };
      antaraCursor = antaraEnd;
      return item;
    });
    return { lord: mahaLord.name, start: new Date(start), end: new Date(end), sub: antaras };
  });
  return <section className="celebrity-dasha-section"><h2>Vimshottari Dasha</h2><p>Mahadasha → Antardasha → Pratyantardasha</p>{periods.map((period) => <CelebrityDashaTile key={`${period.lord}-${period.start.getTime()}`} period={period} />)}</section>;
}

function CelebrityDashaTile({ period, level = 0 }: { period: DashaPeriod; level?: number }) {
  const [expanded, setExpanded] = useState(false);
  const now = Date.now();
  const active = now >= period.start.getTime() && now < period.end.getTime();
  const duration = (start: Date, end: Date) => {
    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();
    if (days < 0) { months -= 1; days += new Date(end.getFullYear(), end.getMonth(), 0).getDate(); }
    if (months < 0) { years -= 1; months += 12; }
    return `${years}y ${months}m ${days}d`;
  };
  return <div className={`birth-dasha-tile level-${level} ${active ? "active" : ""}`}>
    <button className="birth-dasha-heading" type="button" onClick={() => setExpanded((value) => !value)}>
      {level === 0 && <span className="birth-dasha-badge">{period.lord.slice(0, 2)}</span>}{active && level > 0 && <i className="birth-dasha-active-bar" />}
      <span className="birth-dasha-info"><b>{period.lord}</b><small>{duration(period.start, period.end)}{active && <em>Current</em>}</small></span>
      <span className="birth-dasha-range"><b>{dashaDate(period.start)} - {dashaDate(period.end)}</b><small>{level === 0 ? "Antardasha" : level === 1 ? "Pratyantardasha" : "Period"}　{expanded ? "⌃" : "⌄"}</small></span>
    </button>
    {expanded && period.sub.length > 0 && <div className="birth-dasha-sub"><strong>{level === 0 ? "Antardasha" : "Pratyantardasha"}</strong>{period.sub.map((sub) => <CelebrityDashaTile key={`${sub.lord}-${sub.start.getTime()}`} period={sub} level={level + 1} />)}</div>}
  </div>;
}

function InlineKundaliChart({ name, style, positions }: { name: string; style: "south" | "north"; positions: PlanetPlacement[] }) {
  const lagna = positions.find((position) => position.name === "Ascendant");
  const lagnaSign = lagna ? Math.floor(lagna.longitude / 30) % 12 : null;
  const contentBySign = new Map<number, PlanetPlacement[]>();
  positions.forEach((position) => {
    if (position.name === "Ascendant") return;
    const sign = Math.floor(position.longitude / 30) % 12;
    contentBySign.set(sign, [...(contentBySign.get(sign) ?? []), position]);
  });
  const signLabels = (sign: number, hasAscendant: boolean, x: number, y: number, size: number) => {
    const content = contentBySign.get(sign) ?? [];
    if (!hasAscendant && !content.length) return null;
    return <text x={x} y={y} fontSize={size} fontWeight="700" textAnchor="middle">
      {hasAscendant && <><tspan fill="#ffd400">[</tspan><tspan fill="#d32f2f">Asc</tspan><tspan fill="#ffd400">]</tspan></>}
      {content.map((position, index) => <tspan key={position.name} fill="#d32f2f">{hasAscendant || index ? ", " : ""}{grahaShortNames[position.name] ?? position.name.slice(0, 2)}{position.retrograde ? " (R)" : ""}</tspan>)}
    </text>;
  };

  if (style === "south") return <svg className="celebrity-generated-chart" viewBox="0 0 480 480" role="img" aria-label={`${name} South Indian Kundali`}>
    {southCells.map(([col, row, sign]) => {
      const x = 2 + col * 119;
      const y = 2 + row * 119;
      const house = lagnaSign === null ? sign + 1 : (sign - lagnaSign + 12) % 12 + 1;
      const hasAscendant = lagnaSign === sign;
      return <g key={sign}><rect x={x} y={y} width="119" height="119" fill="#fff" stroke="#4e342e" strokeWidth="1.25" />
        <text x={x + 13} y={y + 17} className="kundali-house-label" textAnchor="middle">{house}</text>
        <text x={x + 114} y={y + 17} className="kundali-sign-label" textAnchor="end">{signs[sign]}</text>
        {signLabels(sign, hasAscendant, x + 59.5, y + 65, 12)}
      </g>;
    })}
    <rect x="121" y="121" width="238" height="238" fill="#fff" stroke="#4e342e" />
    <text x="240" y="245" className="kundali-center-name">{name}</text>
    <rect x="1" y="1" width="478" height="478" fill="none" stroke="#4e342e" strokeWidth="2" />
  </svg>;

  return <svg className="celebrity-generated-chart" viewBox="0 0 400 400" role="img" aria-label={`${name} North Indian Kundali`}>
    <rect x=".75" y=".75" width="398.5" height="398.5" fill="#fff" stroke="#4e342e" strokeWidth="1.5" />
    <path d="M0 0L400 400M400 0L0 400M200 0L400 200L200 400L0 200Z" fill="none" stroke="#4e342e" strokeWidth="1.5" />
    {northCentres.map(([xPercent, yPercent], houseIndex) => {
      const x = xPercent * 4;
      const y = yPercent * 4;
      const sign = lagnaSign === null ? houseIndex : (lagnaSign + houseIndex) % 12;
      return <g key={houseIndex}>
        <text x={x} y={y - 11} className="kundali-house-label" textAnchor="middle">{houseIndex + 1}</text>
        <text x={x} y={y} className="kundali-sign-label" textAnchor="middle">{signs[sign]}</text>
        {signLabels(sign, houseIndex === 0, x, y + 12, 10)}
      </g>;
    })}
  </svg>;
}

export default function CelebrityKundali({ name, slug, positions = [], chartImages, chartImageName, chartImageVersion, renderImages = true, bannerAction = "app", birthDate, birthTime, suggestionProfiles = celebrities }: { name: string; slug: string; positions?: PlanetPlacement[]; chartImages?: { south?: string; north?: string }; chartImageName?: string; chartImageVersion?: number; renderImages?: boolean; bannerAction?: "app" | "birth-chart"; birthDate?: string; birthTime?: string; suggestionProfiles?: Array<{ slug: string; name: string; image?: string }> }) {
  const chartUrlForStyle = (style: "south" | "north") => {
    const savedChartUrl = chartImageVersion === 2 && chartImageName === name ? chartImages?.[style] : undefined;
    if (!savedChartUrl) return undefined;
    const revision = new URL(savedChartUrl).pathname.split("/").at(-1) ?? "chart";
    return `/celebrity-chart-image/${encodeURIComponent(slug)}/${style}?v=${encodeURIComponent(revision)}`;
  };
  const byName = new Map(positions.map((position) => [position.name, position]));
  const currentIndex = suggestionProfiles.findIndex((person) => person.slug === slug);
  const suggestedCelebrities = Array.from({ length: Math.min(4, Math.max(0, suggestionProfiles.length - 1)) }, (_, offset) => suggestionProfiles[(currentIndex + offset + 1 + suggestionProfiles.length) % suggestionProfiles.length]).filter((person) => person.slug !== slug).slice(0, 4);
  const rashiLords = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
  const nakshatraLords = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];

  return <>
    <div className="celebrity-chart-pair">
      {(["south", "north"] as const).map((style) => <figure className="celebrity-chart-figure" key={style}>
        <figcaption>{style === "south" ? `${name} Birth Chart` : `${name} Birth Kundali`}</figcaption>
        {renderImages ? chartUrlForStyle(style) ? <a className="celebrity-chart-image-link" href={chartUrlForStyle(style)} target="_blank" rel="noopener noreferrer" aria-label={`Open ${name}'s ${style} Indian chart in a new tab`}><Image className="celebrity-generated-chart" src={chartUrlForStyle(style)!} alt={style === "south" ? `${name} Birth Chart, South Indian style` : `${name} Birth Kundali, North Indian style`} width={style === "south" ? 480 : 400} height={style === "south" ? 480 : 400} unoptimized priority /></a> : <div className="celebrity-chart-unavailable">Cloudinary chart for {name} is not available yet.</div> : <InlineKundaliChart name={name} style={style} positions={positions} />}
      </figure>)}
    </div>
    <aside className={`celebrity-app-banner ${slug === "birth-chart" ? "birth-chart-app-banner" : ""} ${bannerAction === "birth-chart" ? "birth-kundali-banner" : ""}`}>
      <p><span>{bannerAction === "birth-chart" ? "Generate your birth kundali for free !" : "Download the Sripada app for your detailed Kundali analysis."}</span></p>
      {bannerAction === "birth-chart"
        ? <Link href="/#home-birth-form">Create Birth Chart <ExternalArrow /></Link>
        : <a href="https://play.google.com/store/apps/details?id=com.sripada.panchangam" target="_blank" rel="noopener noreferrer">Get the app <ExternalArrow /></a>}
    </aside>
    {bannerAction === "birth-chart" && <nav className="celebrity-profile-suggestions" aria-label="More celebrity birth charts">
      <h2>Explore other celebrity charts</h2>
      <div>{suggestedCelebrities.map((person) => <Link key={person.slug} href={celebrityDetailUrl(person.slug)}>{SHOW_CELEBRITY_PORTRAITS && <span className="celebrity-suggestion-photo">{person.image ? <Image src={person.image} alt="" fill sizes="36px" unoptimized /> : <span>{person.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</span>}</span>}<b>{person.name}</b><ExternalArrow /></Link>)}</div>
    </nav>}
    <section className="celebrity-positions-card" aria-label={`${name} planetary positions`}>
      <div className="celebrity-positions-scroll"><table><thead><tr>{positionColumns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
        <tbody>{planets.map((planet) => {
          const position = byName.get(planet);
          const rashiIndex = position ? Math.floor(position.longitude / 30) : -1;
          const nakshatraIndex = position ? Math.floor(position.longitude / (360 / 27)) : -1;
          const values = [planet, position?.rashi ?? "—", position?.degree ?? "—", position ? `${position.longitude.toFixed(4)}°` : "—", position?.nakshatra ?? "—", rashiIndex >= 0 ? rashiLords[rashiIndex] : "—", nakshatraIndex >= 0 ? nakshatraLords[nakshatraIndex % 9] : "—", position?.pada ?? "—"];
          return <tr key={planet}>{values.map((value, index) => <td data-label={positionColumns[index]} key={positionColumns[index]}>{index === 0 && planet === "Ascendant" ? <span className="celebrity-ascendant-graha">{value}</span> : index === 0 && position?.retrograde ? <span className="celebrity-retrograde-graha">{value}<span aria-label="Retrograde" title="Retrograde">℞</span></span> : value}</td>)}</tr>;
        })}</tbody>
      </table></div>
    </section>
    {birthDate && byName.get("Moon") && <CelebrityVimshottari moonLongitude={byName.get("Moon")!.longitude} birthDate={birthDate} birthTime={birthTime ?? "00:00"} />}
  </>;
}

function ExternalArrow() {
  return <svg className="external-arrow-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 12 12 4M5 4h7v7" /></svg>;
}
