export const grahas = [
  { slug: "sun", name: "Sun" },
  { slug: "moon", name: "Moon" },
  { slug: "mars", name: "Mars" },
  { slug: "mercury", name: "Mercury" },
  { slug: "jupiter", name: "Jupiter" },
  { slug: "venus", name: "Venus" },
  { slug: "saturn", name: "Saturn" },
  { slug: "rahu", name: "Rahu" },
  { slug: "ketu", name: "Ketu" },
];

export const houses = [
  "1st House", "2nd House", "3rd House", "4th House", "5th House", "6th House",
  "7th House", "8th House", "9th House", "10th House", "11th House", "12th House",
];

export const rashis = [
  { slug: "mesha", name: "Mesha" },
  { slug: "vrishabha", name: "Vrishabha" },
  { slug: "mithuna", name: "Mithuna" },
  { slug: "karka", name: "Karka" },
  { slug: "simha", name: "Simha" },
  { slug: "kanya", name: "Kanya" },
  { slug: "tula", name: "Tula" },
  { slug: "vrischika", name: "Vrischika" },
  { slug: "dhanu", name: "Dhanu" },
  { slug: "makara", name: "Makara" },
  { slug: "kumbha", name: "Kumbha" },
  { slug: "meena", name: "Meena" },
];

export const nakshatras = [
  { slug: "ashwini", name: "Ashwini" },
  { slug: "bharani", name: "Bharani" },
  { slug: "krittika", name: "Krittika" },
  { slug: "rohini", name: "Rohini" },
  { slug: "mrigashira", name: "Mrigashira" },
  { slug: "ardra", name: "Ardra" },
  { slug: "punarvasu", name: "Punarvasu" },
  { slug: "pushya", name: "Pushya" },
  { slug: "ashlesha", name: "Ashlesha" },
  { slug: "magha", name: "Magha" },
  { slug: "purva-phalguni", name: "Purva Phalguni" },
  { slug: "uttara-phalguni", name: "Uttara Phalguni" },
  { slug: "hasta", name: "Hasta" },
  { slug: "chitra", name: "Chitra" },
  { slug: "swati", name: "Swati" },
  { slug: "vishakha", name: "Vishakha" },
  { slug: "anuradha", name: "Anuradha" },
  { slug: "jyeshtha", name: "Jyeshtha" },
  { slug: "mula", name: "Mula" },
  { slug: "purva-ashadha", name: "Purva Ashadha" },
  { slug: "uttara-ashadha", name: "Uttara Ashadha" },
  { slug: "shravana", name: "Shravana" },
  { slug: "dhanishta", name: "Dhanishta" },
  { slug: "shatabhisha", name: "Shatabhisha" },
  { slug: "purva-bhadrapada", name: "Purva Bhadrapada" },
  { slug: "uttara-bhadrapada", name: "Uttara Bhadrapada" },
  { slug: "revati", name: "Revati" },
];

export const houseSlug = (index: number) => `house-${index + 1}`;
export const houseName = (index: number) => houses[index];

export function toTitle(value: string) {
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
