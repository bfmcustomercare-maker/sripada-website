import { doc, setDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";

export type CelebrityMediaKind = "portrait" | "kundali-south" | "kundali-north";

export function celebrityMediaDocumentId(slug: string, kind: CelebrityMediaKind) {
  return `${slug}--${kind}`;
}

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

export async function saveCelebrityMedia(slug: string, kind: CelebrityMediaKind, blob: Blob) {
  const imageBase64 = bytesToBase64(new Uint8Array(await blob.arrayBuffer()));
  // Leave room under Firestore's 1 MiB document limit for field names and metadata.
  if (imageBase64.length > 900_000) {
    throw new Error("This image is too large for Firestore. Use a smaller image and try again.");
  }
  await setDoc(doc(db, "celebrityMedia", celebrityMediaDocumentId(slug, kind)), {
    imageBase64,
    contentType: blob.type,
    updatedAt: Date.now(),
  });
}
