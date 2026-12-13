import { auth } from "../../lib/firebase";

export type CelebrityMediaKind = "portrait" | "kundali-south" | "kundali-north";

type CloudinaryUploadResponse = {
  secure_url?: string;
  public_id?: string;
  version?: number;
  error?: { message?: string };
};

function escapeXmlText(value: string) {
  return value.replace(/[<>&"']/g, (character) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[character] ?? character);
}

export async function saveCelebrityMedia(slug: string, kind: CelebrityMediaKind, blob: Blob, expectedChartName?: string) {
  if (kind !== "portrait") {
    if (!expectedChartName) throw new Error("A celebrity name is required when uploading a chart.");
    const svg = await blob.text();
    const hasExpectedName = kind === "kundali-south"
      ? svg.includes(`class="center-name">${escapeXmlText(expectedChartName)}</text>`)
      : svg.includes(`<title id="title">${escapeXmlText(expectedChartName)} Vedic birth chart · North Indian style</title>`);
    if (!hasExpectedName) {
      throw new Error(`The generated ${kind === "kundali-south" ? "South Indian" : "North Indian"} chart was not generated for ${expectedChartName}. It was not uploaded.`);
    }
    blob = new Blob([svg], { type: "image/svg+xml" });
  }
  // This is the public Cloudinary account identifier configured for Sripada;
  // keep an env override for other deployments, but allow production imports
  // to work even when the public env var was not added to the hosting project.
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() || "q3rbjnug";
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim() || "kundali_admin_upload";

  const extension = blob.type === "image/svg+xml" ? "svg" : blob.type === "image/png" ? "png" : "jpg";
  const formData = new FormData();
  formData.set("file", blob, `${slug}-${kind}.${extension}`);
  formData.set("upload_preset", uploadPreset);
  formData.set("public_id", `sripada-celebrities/${slug}/${kind}-${Date.now()}`);
  if (kind !== "portrait" && expectedChartName) {
    const style = kind === "kundali-south" ? "South Indian" : "North Indian";
    const metadata = new URLSearchParams({
      alt: `${expectedChartName} Vedic ${style} birth chart`,
      caption: `${expectedChartName} ${style} Indian style Vedic birth chart and Kundali`,
    });
    formData.set("context", metadata.toString().replaceAll("&", "|"));
  }

  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: "POST",
    body: formData,
  });
  let result: CloudinaryUploadResponse;
  try {
    result = await response.json() as CloudinaryUploadResponse;
  } catch {
    throw new Error("Cloudinary returned an unreadable response while uploading the image.");
  }
  if (!response.ok || !result.secure_url || !result.public_id || !result.version) {
    throw new Error(result.error?.message || `Cloudinary image upload failed (${response.status}).`);
  }
  // Preserve charts as vector SVG to keep fine lines and labels crisp.
  // Portraits use Cloudinary's browser-aware format and quality optimization.
  if (kind !== "portrait") return result.secure_url;
  return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/upload/f_auto,q_auto/v${result.version}/${result.public_id}`;
}

export async function deleteCelebrityCloudinaryAssets(profile: { slug: string; image?: string; chartImages?: { south?: string; north?: string } }) {
  const urls = [profile.image, profile.chartImages?.south, profile.chartImages?.north].filter((url): url is string => Boolean(url));
  if (!urls.length) return 0;
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in as the admin before deleting this profile's Cloudinary images.");
  const response = await fetch("/api/admin/cloudinary/delete", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await user.getIdToken()}`,
    },
    body: JSON.stringify({ slug: profile.slug, urls }),
  });
  const result = await response.json() as { error?: string; failures?: string[]; deleted?: number };
  if (!response.ok) throw new Error(result.failures?.join("; ") || result.error || "Could not delete the profile's Cloudinary images.");
  return result.deleted ?? 0;
}
