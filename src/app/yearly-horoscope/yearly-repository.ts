import yearlyData from "./yearly-data.json";

export const yearlySectionKeys = ["jobBusiness", "financial", "family", "education", "health"] as const;
export type YearlySectionKey = (typeof yearlySectionKeys)[number];
export type YearlySections = Record<YearlySectionKey, string>;
export type EditableYearlySign = Omit<(typeof yearlyData.signs)[number], "description"> & YearlySections;
export type EditableYearlyData = { year: number; signs: EditableYearlySign[] };

const sectionHeadings: Record<YearlySectionKey, string[]> = {
  jobBusiness: ["Job & Business"],
  financial: ["Financial Status & Assets", "Financial"],
  family: ["Family & Marriage", "Family"],
  education: ["Education & Competitive Exams", "Education"],
  health: ["Health"],
};

function splitDescription(description: string): YearlySections {
  const lines = description.split("\n");
  const result: YearlySections = { jobBusiness: "", financial: "", family: "", education: "", health: "" };
  for (const line of lines) {
    const separator = line.indexOf(":");
    if (separator < 0) continue;
    const heading = line.slice(0, separator).trim();
    const key = yearlySectionKeys.find((candidate) => sectionHeadings[candidate].includes(heading));
    if (key) result[key] = line.slice(separator + 1).trim();
  }
  return result;
}

export function defaultYearlyData(): EditableYearlyData {
  return {
    year: yearlyData.year,
    signs: yearlyData.signs.map(({ description, ...sign }) => ({ ...sign, ...splitDescription(description) })),
  };
}

export function isEditableYearlyData(value: unknown): value is EditableYearlyData {
  if (!value || typeof value !== "object") return false;
  const data = value as Partial<EditableYearlyData>;
  return Number.isInteger(data.year) && Array.isArray(data.signs) && data.signs.length === yearlyData.signs.length &&
    data.signs.every((sign) => sign && typeof sign === "object" && yearlySectionKeys.every((key) => typeof sign[key] === "string"));
}
