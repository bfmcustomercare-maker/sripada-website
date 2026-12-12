"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import SiteHeader from "../site-header";
import { celebrities, SHOW_CELEBRITY_PORTRAITS } from "./celebrity-data";
import { celebrityRepository } from "./celebrity-repository";
import { celebrityDetailUrl } from "./celebrity-detail-url";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function CelebrityChartsPage() {
  const [profiles, setProfiles] = useState(celebrities);
  const [query, setQuery] = useState("");
  const [activeLetter, setActiveLetter] = useState("All");
  useEffect(() => {
    let active = true;
    celebrityRepository.readAll().then((items) => { if (active) setProfiles(items); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const letters = useMemo(() => new Set(profiles.map((person) => person.name[0].toUpperCase())), [profiles]);
  const filtered = useMemo(() => profiles.filter((person) => {
    const matchesQuery = person.name.toLowerCase().includes(query.trim().toLowerCase());
    return matchesQuery && (activeLetter === "All" || person.name.toUpperCase().startsWith(activeLetter));
  }), [activeLetter, profiles, query]);
  const grouped = useMemo(() => filtered.reduce<Record<string, typeof filtered>>((groups, person) => {
    const letter = person.name[0].toUpperCase();
    groups[letter] ??= [];
    groups[letter].push(person);
    return groups;
  }, {}), [filtered]);

  return <main className="celebrity-page">
    <SiteHeader />
    <section className="celebrity-hero">
      <span className="celebrity-eyebrow">Sripada Astrology Library</span>
      <h1>Celebrity <em>Kundali</em></h1>
      <p>Browse notable personalities alphabetically and explore their birth details and kundali.</p>
      <label className="celebrity-search"><span>⌕</span><input value={query} onChange={(event) => { setQuery(event.target.value); setActiveLetter("All"); }} placeholder="Search a celebrity" aria-label="Search celebrities" /></label>
    </section>
    <section className="celebrity-directory" aria-label="Celebrity directory">
      <nav className="celebrity-alphabet" aria-label="Filter celebrities by first letter">
        <button className={activeLetter === "All" ? "active" : ""} onClick={() => setActiveLetter("All")}>All</button>
        {alphabet.map((letter) => <button key={letter} disabled={!letters.has(letter)} className={activeLetter === letter ? "active" : ""} onClick={() => setActiveLetter(letter)}>{letter}</button>)}
      </nav>
      <div className="celebrity-list-heading"><div><span>THE DIRECTORY</span><h2>{activeLetter === "All" ? "Browse A to Z" : `Names beginning with ${activeLetter}`}</h2></div><p>{filtered.length} {filtered.length === 1 ? "profile" : "profiles"}</p></div>
      {filtered.length ? <div className="celebrity-name-groups">{Object.entries(grouped).map(([letter, people]) => <section className="celebrity-letter-group" key={letter}><h3>{letter}</h3><div className="celebrity-name-list">{people.map((person) => <Link href={celebrityDetailUrl(person.slug)} className="celebrity-name-link" key={person.slug}>{SHOW_CELEBRITY_PORTRAITS && <span className="celebrity-name-avatar">{person.image ? <Image src={person.image} alt="" fill sizes="36px" unoptimized /> : person.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</span>}<span>{person.name}</span></Link>)}</div></section>)}</div> : <div className="celebrity-empty"><b>No celebrities found</b><p>Try another name or choose a different letter.</p></div>}
    </section>
  </main>;
}
