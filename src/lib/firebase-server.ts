import { getApp, getApps, initializeApp } from "firebase/app";
import { unstable_cache } from "next/cache";
import { collection, doc, getDoc, getDocs, getFirestore } from "firebase/firestore";
import { firebaseConfig } from "./firebase-config";
import { canonicalCelebrityName, celebrities, type Celebrity } from "../app/celebrity-charts/celebrity-data";
import { defaultYearlyData, isEditableYearlyData, type EditableYearlyData } from "../app/yearly-horoscope/yearly-repository";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);

async function readCelebrityProfiles(): Promise<Celebrity[]> {
  try {
    const snapshot = await getDocs(collection(db, "celebrities"));
    const profiles = new Map(celebrities.map((person) => [person.slug, person]));
    for (const item of snapshot.docs) {
      const value = item.data();
      if (value.deleted) profiles.delete(item.id);
      else {
        const profile = { ...value, slug: item.id } as Celebrity;
        profiles.set(item.id, { ...profile, name: canonicalCelebrityName(profile) });
      }
    }
    return [...profiles.values()].sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return celebrities;
  }
}

export async function getPublicCelebrityProfiles(): Promise<Celebrity[]> {
  return readCelebrityProfiles();
}

export async function getPublicCelebrityProfile(slug: string): Promise<Celebrity | null> {
  const profile = (await getPublicCelebrityProfiles()).find((item) => item.slug === slug);
  return profile ?? null;
}

export async function getPublicCelebrityMedia(slug: string, kind: "portrait" | "kundali-south" | "kundali-north") {
  try {
    const snapshot = await getDoc(doc(db, "celebrityMedia", `${slug}--${kind}`));
    if (!snapshot.exists()) return null;
    const data = snapshot.data();
    if (typeof data.imageBase64 !== "string" || typeof data.contentType !== "string") return null;
    return { imageBase64: data.imageBase64, contentType: data.contentType };
  } catch {
    return null;
  }
}

const readCachedYearlyHoroscope = unstable_cache(async (): Promise<EditableYearlyData> => {
  try {
    const snapshot = await getDoc(doc(db, "yearlyHoroscope", "current"));
    const data = snapshot.exists() ? snapshot.data() : null;
    return isEditableYearlyData(data) ? data : defaultYearlyData();
  } catch {
    return defaultYearlyData();
  }
}, ["public-yearly-horoscope-v1"], { revalidate: 60 });

export async function getPublicYearlyHoroscope(): Promise<EditableYearlyData> {
  return readCachedYearlyHoroscope();
}
