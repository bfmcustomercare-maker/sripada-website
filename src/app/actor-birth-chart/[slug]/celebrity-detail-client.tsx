"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import SiteHeader from "../../site-header";
import type { Celebrity } from "../../celebrity-charts/celebrity-data";
import { SHOW_CELEBRITY_PORTRAITS } from "../../celebrity-charts/celebrity-data";
import { celebrityRepository } from "../../celebrity-charts/celebrity-repository";
import CelebrityKundali from "../../celebrity-charts/celebrity-kundali";

function formatBirthDate(value: string) {
  if (!value) return "Not available";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

export default function CelebrityDetailClient({ slug, initialPerson, initialProfiles }: { slug: string; initialPerson: Celebrity; initialProfiles: Celebrity[] }) {
  const [person, setPerson] = useState<Celebrity>(initialPerson);
  const [profiles, setProfiles] = useState<Celebrity[]>(initialProfiles);

  useEffect(() => {
    let active = true;
    celebrityRepository.readAll().then((profiles) => {
      if (!active) return;
      setProfiles(profiles);
      setPerson(profiles.find((item) => item.slug === slug) ?? initialPerson);
    }).catch(() => {});
    return () => { active = false; };
  }, [slug, initialPerson]);

  const moonSign = (person?.rashi ?? "").replace(/\s*\(Moon in [^)]+\)/i, "").trim();

  return <main className="celebrity-page celebrity-detail-page">
    <SiteHeader />
    <div className="celebrity-detail-wrap">
      <nav className="celebrity-breadcrumb"><Link href="/celebrity-Kundali">Celebrity Kundali</Link><span>/</span><b>{person.name}</b></nav>
      <section className="celebrity-profile-card">
        <header className="celebrity-birth-hero">
          <div className="celebrity-profile-identity">{SHOW_CELEBRITY_PORTRAITS && <div className="celebrity-portrait">{person.image ? <Image src={person.image} alt={person.name} fill priority sizes="68px" unoptimized /> : <div className="celebrity-portrait-placeholder"><span aria-hidden="true">{person.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("")}</span></div>}</div>}<div className="celebrity-profile-info"><h1>{person.name}</h1></div></div>
          <div className="celebrity-birth-datetime"><span>{formatBirthDate(person.birthDate)}</span><span>{person.birthTime || "Time not available"}</span></div>
          <div className="celebrity-birth-place"><span aria-hidden="true">📍</span><span>{person.birthPlace ? person.birthPlace.split(",")[0].trim() : "Place not available"}</span><span className="celebrity-birth-separator">|</span><span>{person.sex || "Sex not available"}</span></div>
        </header>
        <section className="celebrity-tab-panel">
          <div className="celebrity-chart-summary">
            <div><span>Ascendant</span><b>{person.ascendant || "—"}</b></div>
            <div><span>Moon Sign</span><b>{moonSign || "—"}</b></div>
            <div><span>Nakshatra</span><b>{person.birthNakshatra || "—"}</b></div>
          </div>
          <div className="celebrity-kundali-card"><CelebrityKundali name={person.name} slug={person.slug} positions={person.planetPositions} chartImages={person.chartImages} chartImageName={person.chartImageName} chartImageVersion={person.chartImageVersion} bannerAction="birth-chart" birthDate={person.birthDate} birthTime={person.birthTime} suggestionProfiles={profiles} /></div>
        </section>
      </section>
    </div>
  </main>;
}
