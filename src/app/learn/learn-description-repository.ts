import { readBrowserStorage, writeBrowserStorage } from "../../lib/browser-storage";

export type LearnDescriptions = Record<string, string[]>;

function parseDescription(value: unknown): string[] | null {
  if (typeof value === "string") {
    const paragraphs = value.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
    return paragraphs;
  }
  if (Array.isArray(value) && value.every((paragraph) => typeof paragraph === "string")) {
    const paragraphs = value.map((paragraph) => paragraph.trim()).filter(Boolean);
    return paragraphs.length ? paragraphs : null;
  }
  return null;
}

/** Persistence contract for Learn copy. Replace the adapter here when adding an API or database. */
export interface LearnDescriptionRepository {
  readAll(): Promise<LearnDescriptions>;
  save(key: string, description: string[] | null): Promise<LearnDescriptions>;
  replaceAll(descriptions: LearnDescriptions): Promise<void>;
}

const STORAGE_KEY = "sripada-learn-descriptions-v1";

const localStorageRepository: LearnDescriptionRepository = {
  async readAll() {
    if (typeof window === "undefined") return {};
    const raw = readBrowserStorage("local", STORAGE_KEY);
    if (!raw) return {};
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Saved Learn descriptions have an invalid format.");
    }
    const descriptions: LearnDescriptions = {};
    for (const [key, description] of Object.entries(value)) {
      const paragraphs = parseDescription(description);
      if (!paragraphs) throw new Error(`Saved description “${key}” must be text or an array of paragraph strings.`);
      descriptions[key] = paragraphs;
    }
    return descriptions;
  },

  async save(key, description) {
    const descriptions = await this.readAll();
    if (description?.length) descriptions[key] = description.map((paragraph) => paragraph.trim()).filter(Boolean);
    else delete descriptions[key];
    await this.replaceAll(descriptions);
    return descriptions;
  },

  async replaceAll(descriptions) {
    if (Object.values(descriptions).some((paragraphs) => !Array.isArray(paragraphs) || paragraphs.some((paragraph) => typeof paragraph !== "string"))) {
      throw new Error("Descriptions must be arrays of paragraph strings.");
    }
    if (typeof window !== "undefined") {
      if (!writeBrowserStorage("local", STORAGE_KEY, JSON.stringify(descriptions))) {
        throw new Error("Browser storage is disabled. Enable storage to save Learn descriptions.");
      }
    }
  },
};

// UI code depends on this contract, not on the storage mechanism.
export const learnDescriptionRepository: LearnDescriptionRepository = localStorageRepository;

export const learnDescriptionKey = {
  graha: (grahaSlug: string) => `graha:${grahaSlug}`,
  house: (houseNumber: number) => `house:${houseNumber}`,
  nakshatra: (nakshatraSlug: string) => `nakshatra:${nakshatraSlug}`,
  placement: (grahaSlug: string, houseNumber: number) => `placement:${grahaSlug}:${houseNumber}`,
  combination: (grahaSlug: string, houseNumber: number, rashiSlug: string) => `combination:${grahaSlug}:${houseNumber}:${rashiSlug}`,
};
