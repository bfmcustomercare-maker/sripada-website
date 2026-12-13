export type CelebrityMediaKind = "portrait" | "kundali-south" | "kundali-north";

type CloudinaryUploadResponse = {
  secure_url?: string;
  public_id?: string;
  version?: number;
  error?: { message?: string };
};

export async function saveCelebrityMedia(slug: string, kind: CelebrityMediaKind, blob: Blob) {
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
