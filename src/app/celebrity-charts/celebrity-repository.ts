import { collection, doc, getDocs, setDoc, writeBatch } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { readBrowserStorage } from "../../lib/browser-storage";
import { celebrities, type Celebrity } from "./celebrity-data";

export interface CelebrityRepository {
  readAll(): Promise<Celebrity[]>;
  save(profile: Celebrity): Promise<Celebrity[]>;
  delete(slug: string): Promise<Celebrity[]>;
  writeAll(profiles: Celebrity[]): Promise<void>;
}

const COLLECTION = "celebrities";
const LEGACY_STORAGE_KEY = "sripada-celebrity-profiles-v1";
const clean = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

async function readCloudProfiles(): Promise<Celebrity[]> {
  const snapshot = await getDocs(collection(db, COLLECTION));
  return snapshot.docs.map((item) => ({ slug: item.id, ...item.data() }) as Celebrity & { deleted?: boolean })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function mergeProfiles(stored: Array<Celebrity & { deleted?: boolean }>): Celebrity[] {
  const profiles = new Map(celebrities.map((person) => [person.slug, person]));
  for (const person of stored) {
    if (person.deleted) profiles.delete(person.slug);
    else profiles.set(person.slug, person);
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
    await setDoc(doc(db, COLLECTION, profile.slug), clean(profile));
    return this.readAll();
  },

  async delete(slug) {
    await setDoc(doc(db, COLLECTION, slug), { slug, deleted: true });
    return this.readAll();
  },

  async writeAll(profiles) {
    const batch = writeBatch(db);
    for (const profile of profiles) batch.set(doc(db, COLLECTION, profile.slug), clean(profile));
    await batch.commit();
  },
};

export const celebrityRepository = firebaseRepository;
