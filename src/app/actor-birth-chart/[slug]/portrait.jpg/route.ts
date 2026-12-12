import { NextResponse } from "next/server";
import { getPublicCelebrityMedia } from "../../../../lib/firebase-server";

type RouteProps = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: RouteProps) {
  const { slug } = await params;
  const media = await getPublicCelebrityMedia(slug, "portrait");
  if (!media || !media.contentType.startsWith("image/") || media.imageBase64.length > 1_200_000) {
    return new NextResponse("Not found", { status: 404 });
  }
  return new NextResponse(Buffer.from(media.imageBase64, "base64"), {
    headers: {
      "Content-Type": media.contentType,
      "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
