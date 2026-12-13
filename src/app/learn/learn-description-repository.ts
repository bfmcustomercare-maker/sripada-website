import { readBrowserStorage, writeBrowserStorage } from "../../lib/browser-storage";

export type LearnDescriptions = Record<string, string>;

/** Persistence contract for Learn copy. Replace the adapter here when adding an API or database. */
export interface LearnDescriptionRepository {
  readAll(): Promise<LearnDescriptions>;
  save(key: string, description: string | null): Promise<LearnDescriptions>;
  replaceAll(descriptions: LearnDescriptions): Promise<void>;
}

const STORAGE_KEY = "sripada-learn-descriptions-v1";

const localStorageRepository: LearnDescriptionRepository = {
  async readAll() {
    if (typeof window === "undefined") return {};
    const raw = readBrowserStorage("local", STORAGE_KEY);
    if (!raw) return {};
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value) || Object.values(value).some((item) => typeof item !== "string")) {
      throw new Error("Saved Learn descriptions have an invalid format.");
    }
    return value as LearnDescriptions;
  },

  async save(key, description) {
    const descriptions = await this.readAll();
    if (description?.trim()) descriptions[key] = description.trim();
    else delete descriptions[key];
    await this.replaceAll(descriptions);
    return descriptions;
  },

  async replaceAll(descriptions) {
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
