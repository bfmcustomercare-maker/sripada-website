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
