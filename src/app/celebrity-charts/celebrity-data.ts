import type { PlanetPlacement } from "./birth-chart-calculator";

export type Celebrity = {
  slug: string;
  name: string;
  birthDate: string;
  birthTime: string;
  birthPlace: string;
  sex: string;
  rashi: string;
  birthNakshatra: string;
  ascendant: string;
  image: string;
  latitude?: number;
  longitude?: number;
  planetPositions?: PlanetPlacement[];
  chartCalculatedAt?: string;
  chartImages?: { south?: string; north?: string };
  chartImageName?: string;
  chartImageVersion?: number;
};

// Biography and chart fields are left empty until verified birth information is added.
export const celebrities: Celebrity[] = [
  "Aamir Khan", "Aishwarya Rai Bachchan", "Allu Arjun", "Amitabh Bachchan", "Anushka Sharma",
  "Chiranjeevi", "Deepika Padukone", "Dhanush", "Hrithik Roshan", "Jr NTR", "Kamal Haasan",
  "Mahesh Babu", "Mammootty", "Mohanlal", "Prabhas", "R. Madhavan", "Rajinikanth", "Ram Charan",
  "Ranbir Kapoor", "Salman Khan", "Samantha Ruth Prabhu", "Shah Rukh Khan", "Suriya", "Vijay", "Yash",
].map((name) => ({
  name,
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
  birthDate: "",
  birthTime: "",
  birthPlace: "",
  sex: "",
  rashi: "",
  birthNakshatra: "",
  ascendant: "",
  image: "",
  latitude: undefined,
  longitude: undefined,
  planetPositions: [],
  chartCalculatedAt: "",
})).sort((a, b) => a.name.localeCompare(b.name));

function normalizedName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function celebrityNameMatchesBirthplace(profile: Pick<Celebrity, "name" | "birthPlace">) {
  const name = typeof profile.name === "string" ? normalizedName(profile.name) : "";
  const birthPlace = typeof profile.birthPlace === "string" ? profile.birthPlace : "";
  if (!name || !birthPlace) return false;
  return name === normalizedName(birthPlace) || name === normalizedName(birthPlace.split(",")[0] ?? "");
}

export function canonicalCelebrityName(profile: Pick<Celebrity, "slug" | "name" | "birthPlace">): string {
  const knownProfile = celebrities.find((person) => person.slug === profile.slug);
  const fallbackName = knownProfile?.name ?? profile.slug.split("-").filter(Boolean).map((part) => part[0].toUpperCase() + part.slice(1)).join(" ");
  if (celebrityNameMatchesBirthplace(profile)) return fallbackName;
  return typeof profile.name === "string" ? profile.name : fallbackName;
}

export function normalizeCelebrityProfile<T extends Celebrity>(profile: T): T {
  if (!celebrityNameMatchesBirthplace(profile)) return profile;
  // Keep the original media URLs available for admin cleanup, but the public
  // chart component rejects them because chartImageName no longer matches.
  return { ...profile, name: canonicalCelebrityName(profile) };
}
export function celebrityAge(date: string): number | null {
  if (!date) return null;
  const birth = new Date(`${date}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  if (now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate())) age--;
  return age;
}
// Set to true to show stored celebrity portraits across the site again.
export const SHOW_CELEBRITY_PORTRAITS = false;
