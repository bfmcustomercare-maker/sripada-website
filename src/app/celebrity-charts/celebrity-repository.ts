import { collection, deleteField, doc, getDocs, setDoc, writeBatch } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { readBrowserStorage } from "../../lib/browser-storage";
import { canonicalCelebrityName, celebrities, normalizeCelebrityProfile, type Celebrity } from "./celebrity-data";

export interface CelebrityRepository {
  readAll(): Promise<Celebrity[]>;
  save(profile: Celebrity): Promise<Celebrity[]>;
  delete(slug: string): Promise<Celebrity[]>;
  deleteMany(slugs: string[]): Promise<Celebrity[]>;
  repairNamesMatchingBirthplaces(): Promise<number>;
  writeAll(profiles: Celebrity[]): Promise<void>;
}

const COLLECTION = "celebrities";
const LEGACY_STORAGE_KEY = "sripada-celebrity-profiles-v1";
const clean = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

async function readCloudProfiles(): Promise<Celebrity[]> {
  const snapshot = await getDocs(collection(db, COLLECTION));
  return snapshot.docs.map((item) => ({ slug: item.id, ...item.data() }) as Celebrity & { deleted?: boolean })
    // Tombstones intentionally contain no name; don't let sorting them make
    // the whole read fail (which leaves the public directory on its defaults).
    .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
}

function mergeProfiles(stored: Array<Celebrity & { deleted?: boolean }>): Celebrity[] {
  const profiles = new Map(celebrities.map((person) => [person.slug, person]));
  for (const person of stored) {
    if (person.deleted) profiles.delete(person.slug);
    else profiles.set(person.slug, normalizeCelebrityProfile(person));
  }
  return [...profiles.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const firebaseRepository: CelebrityRepository = {
  async readAll() {
    const stored = await readCloudProfiles();
    if (stored.length === 0 && typeof window !== "undefined") {
      const legacy = readBrowserStorage("local", LEGACY_STORAGE_KEY);
      if (legacy) {
        const oldProfiles = JSON.parse(legacy) as Celebrity[];
        if (Array.isArray(oldProfiles) && oldProfiles.length) {
          const batch = writeBatch(db);
          for (const profile of oldProfiles) batch.set(doc(db, COLLECTION, profile.slug), clean(profile));
          await batch.commit();
          return mergeProfiles(oldProfiles);
        }
      }
    }
    return mergeProfiles(stored);
  },

  async save(profile) {
    await setDoc(doc(db, COLLECTION, profile.slug), clean(normalizeCelebrityProfile(profile)));
    return this.readAll();
  },

  async delete(slug) {
    return this.deleteMany([slug]);
  },

  async deleteMany(slugs) {
    const mediaCollection = collection(db, "celebrityMedia");
    for (let index = 0; index < slugs.length; index += 150) {
      const batch = writeBatch(db);
      for (const slug of slugs.slice(index, index + 150)) {
        for (const kind of ["portrait", "kundali-south", "kundali-north"]) {
          batch.delete(doc(mediaCollection, `${slug}--${kind}`));
        }
        batch.set(doc(db, COLLECTION, slug), { slug, deleted: true });
      }
      await batch.commit();
    }
    return this.readAll();
  },

  async repairNamesMatchingBirthplaces() {
    const snapshot = await getDocs(collection(db, COLLECTION));
    const repairs = snapshot.docs.flatMap((item) => {
      const profile = { slug: item.id, ...item.data() } as Celebrity & { deleted?: boolean };
      if (profile.deleted) return [];
      const correctedName = canonicalCelebrityName(profile);
      return correctedName !== profile.name ? [{ ref: item.ref, name: correctedName }] : [];
    });
    for (let index = 0; index < repairs.length; index += 450) {
      const batch = writeBatch(db);
      for (const repair of repairs.slice(index, index + 450)) batch.update(repair.ref, { name: repair.name, chartImages: deleteField(), chartImageName: deleteField(), chartImageVersion: deleteField() });
      await batch.commit();
    }
    return repairs.length;
  },

  async writeAll(profiles) {
    for (let index = 0; index < profiles.length; index += 450) {
      const batch = writeBatch(db);
      for (const profile of profiles.slice(index, index + 450)) {
        batch.set(doc(db, COLLECTION, profile.slug), clean(normalizeCelebrityProfile(profile)));
      }
      await batch.commit();
    }
  },
};

export const celebrityRepository = firebaseRepository;
