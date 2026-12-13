import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, writeBatch } from "firebase/firestore";
import { readBrowserStorage } from "../../lib/browser-storage";
import { db } from "../../lib/firebase";

export type LearnDescriptions = Record<string, string[]>;

function parseDescription(value: unknown): string[] | null {
  if (typeof value === "string") {
    const paragraphs = value.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
    return paragraphs;
  }
  if (Array.isArray(value) && value.every((paragraph) => typeof paragraph === "string")) {
    const paragraphs = value.map((paragraph) => paragraph.trim()).filter(Boolean);
    return paragraphs;
  }
  return null;
}

/** Persistence contract for Learn copy. Replace the adapter here when adding an API or database. */
export interface LearnDescriptionRepository {
  readAll(): Promise<LearnDescriptions>;
  read(key: string): Promise<string[] | null>;
  save(key: string, description: string[] | null): Promise<LearnDescriptions>;
  replaceAll(descriptions: LearnDescriptions): Promise<void>;
  migrateLocalDescriptionsIfEmpty(): Promise<number>;
}

const STORAGE_KEY = "sripada-learn-descriptions-v1";
const COLLECTION = "learnDescriptions";

function parseLocalDescriptions(raw: string): LearnDescriptions {
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Saved Learn descriptions have an invalid format.");
  const descriptions: LearnDescriptions = {};
  for (const [key, description] of Object.entries(value)) {
    const paragraphs = parseDescription(description);
    if (!paragraphs) throw new Error(`Saved description “${key}” must be text or an array of paragraph strings.`);
    if (paragraphs.length) descriptions[key] = paragraphs;
  }
  return descriptions;
}

const firestoreRepository: LearnDescriptionRepository = {
  async readAll() {
    const snapshot = await getDocs(collection(db, COLLECTION));
    const descriptions: LearnDescriptions = {};
    for (const item of snapshot.docs) {
      const data = item.data();
      const paragraphs = parseDescription(data.paragraphs ?? data.description);
      if (!paragraphs) throw new Error(`Firestore description “${item.id}” has an invalid format.`);
      if (paragraphs.length) descriptions[item.id] = paragraphs;
    }
    return descriptions;
  },

  async read(key) {
    const snapshot = await getDoc(doc(db, COLLECTION, key));
    if (!snapshot.exists()) return null;
    const data = snapshot.data();
    const paragraphs = parseDescription(data.paragraphs ?? data.description);
    if (!paragraphs) throw new Error(`Firestore description “${key}” has an invalid format.`);
    return paragraphs.length ? paragraphs : null;
  },

  async save(key, description) {
    const paragraphs = (description ?? []).map((paragraph) => paragraph.trim()).filter(Boolean);
    if (paragraphs.length) await setDoc(doc(db, COLLECTION, key), { paragraphs, updatedAt: new Date().toISOString() });
    else await deleteDoc(doc(db, COLLECTION, key));
    return this.readAll();
  },

  async replaceAll(descriptions) {
    if (Object.values(descriptions).some((paragraphs) => !Array.isArray(paragraphs) || paragraphs.some((paragraph) => typeof paragraph !== "string"))) {
      throw new Error("Descriptions must be arrays of paragraph strings.");
    }
    const existing = await getDocs(collection(db, COLLECTION));
    const operations: Array<{ type: "delete"; ref: ReturnType<typeof doc> } | { type: "set"; ref: ReturnType<typeof doc>; paragraphs: string[] }> = [];
    for (const item of existing.docs) {
      if (!(item.id in descriptions)) operations.push({ type: "delete", ref: item.ref });
    }
    for (const [key, paragraphs] of Object.entries(descriptions)) {
      operations.push({ type: "set", ref: doc(db, COLLECTION, key), paragraphs: paragraphs.map((paragraph) => paragraph.trim()).filter(Boolean) });
    }
    for (let index = 0; index < operations.length; index += 450) {
      const batch = writeBatch(db);
      for (const operation of operations.slice(index, index + 450)) {
        if (operation.type === "delete") batch.delete(operation.ref);
        else batch.set(operation.ref, { paragraphs: operation.paragraphs, updatedAt: new Date().toISOString() });
      }
      await batch.commit();
    }
  },

  async migrateLocalDescriptionsIfEmpty() {
    if (typeof window === "undefined") return 0;
    const cloud = await getDocs(collection(db, COLLECTION));
    if (cloud.size) return 0;
    const raw = readBrowserStorage("local", STORAGE_KEY);
    if (!raw) return 0;
    const legacy = parseLocalDescriptions(raw);
    if (!Object.keys(legacy).length) return 0;
    await this.replaceAll(legacy);
    return Object.keys(legacy).length;
  },
};

// UI code depends on this contract, not on the storage mechanism.
export const learnDescriptionRepository: LearnDescriptionRepository = firestoreRepository;

export const learnDescriptionKey = {
  graha: (grahaSlug: string) => `graha:${grahaSlug}`,
  house: (houseNumber: number) => `house:${houseNumber}`,
  nakshatra: (nakshatraSlug: string) => `nakshatra:${nakshatraSlug}`,
  placement: (grahaSlug: string, houseNumber: number) => `placement:${grahaSlug}:${houseNumber}`,
  combination: (grahaSlug: string, houseNumber: number, rashiSlug: string) => `combination:${grahaSlug}:${houseNumber}:${rashiSlug}`,
};
