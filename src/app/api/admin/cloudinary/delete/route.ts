import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { firebaseConfig } from "../../../../../lib/firebase-config";

type CloudinaryDeleteResponse = { result?: string; error?: { message?: string } };
type FirebaseLookupResponse = { users?: Array<{ email?: string; emailVerified?: boolean; disabled?: boolean }> };

function cloudinaryPublicId(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.hostname !== `res.cloudinary.com` || url.pathname.split("/")[1] !== (process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() || "q3rbjnug")) return null;
  const marker = "/image/upload/";
  const markerIndex = url.pathname.indexOf(marker);
  if (markerIndex < 0) return null;
  const path = url.pathname.slice(markerIndex + marker.length).split("/");
  while (path.length && (/^(?:f_|q_|w_|h_|c_|g_|dpr_|e_|fl_|ar_|b_|t_)/.test(path[0]) || /^v\d+$/.test(path[0]))) path.shift();
  const last = path.at(-1);
  if (!last) return null;
  path[path.length - 1] = last.replace(/\.[^.]+$/, "");
  return decodeURIComponent(path.join("/"));
}

async function verifyAdminToken(idToken: string) {
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
    cache: "no-store",
  });
  if (!response.ok) return false;
  const data = await response.json() as FirebaseLookupResponse;
  const user = data.users?.[0];
  const adminEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim() || "saibalajimalisetty@gmail.com").toLowerCase();
  return Boolean(user && !user.disabled && user.email?.toLowerCase() === adminEmail);
}

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const idToken = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!idToken || !(await verifyAdminToken(idToken))) {
    return NextResponse.json({ error: "Admin authentication is required." }, { status: 401 });
  }

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() || "q3rbjnug";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!apiKey || !apiSecret) {
    return NextResponse.json({ error: "Cloudinary deletion is not configured. Set CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET on the server." }, { status: 503 });
  }

  let body: { slug?: unknown; urls?: unknown };
  try {
    body = await request.json() as typeof body;
  } catch {
    return NextResponse.json({ error: "Expected a JSON request body." }, { status: 400 });
  }
  if (typeof body.slug !== "string" || !/^[a-z0-9-]+$/.test(body.slug) || !Array.isArray(body.urls) || body.urls.some((url) => typeof url !== "string")) {
    return NextResponse.json({ error: "Invalid celebrity slug or media URL list." }, { status: 400 });
  }

  const allowedPrefix = `sripada-celebrities/${body.slug}/`;
  const publicIds = [...new Set((body.urls as string[]).map(cloudinaryPublicId).filter((id): id is string => Boolean(id && id.startsWith(allowedPrefix))))];
  if (publicIds.length === 0) return NextResponse.json({ deleted: 0 });

  const failures: string[] = [];
  for (const publicId of publicIds) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signatureBase = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = createHash("sha1").update(signatureBase).digest("hex");
    const form = new FormData();
    form.set("public_id", publicId);
    form.set("api_key", apiKey);
    form.set("timestamp", timestamp);
    form.set("signature", signature);
    try {
      const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`, { method: "POST", body: form, cache: "no-store" });
      const result = await response.json() as CloudinaryDeleteResponse;
      if (!response.ok || (result.result !== "ok" && result.result !== "not found")) failures.push(`${publicId}: ${result.error?.message ?? result.result ?? `HTTP ${response.status}`}`);
    } catch (error) {
      failures.push(`${publicId}: ${error instanceof Error ? error.message : "Cloudinary request failed"}`);
    }
  }
  if (failures.length) return NextResponse.json({ error: "Some Cloudinary assets could not be deleted.", failures }, { status: 502 });
  return NextResponse.json({ deleted: publicIds.length });
}
