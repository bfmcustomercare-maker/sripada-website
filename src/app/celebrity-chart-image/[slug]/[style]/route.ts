import { NextResponse } from "next/server";
import { getPublicCelebrityProfile } from "../../../../lib/firebase-server";

type RouteProps = { params: Promise<{ slug: string; style: string }> };

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: RouteProps) {
  const { slug, style: rawStyle } = await params;
  if (!/^[a-z0-9-]+$/.test(slug) || (rawStyle !== "south" && rawStyle !== "north")) {
    return new NextResponse("Not found", { status: 404 });
  }
  const profile = await getPublicCelebrityProfile(slug);
  if (!profile || profile.chartImageVersion !== 2 || profile.chartImageName !== profile.name) {
    return new NextResponse("Verified chart not found", { status: 404 });
  }
  const url = profile.chartImages?.[rawStyle];
  if (!url) return new NextResponse("Chart not found", { status: 404 });

  let chartUrl: URL;
  try {
    chartUrl = new URL(url);
  } catch {
    return new NextResponse("Invalid chart URL", { status: 502 });
  }
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() || "q3rbjnug";
  if (chartUrl.protocol !== "https:" || chartUrl.hostname !== "res.cloudinary.com" || chartUrl.pathname.split("/")[1] !== cloudName) {
    return new NextResponse("Chart is not stored in the configured Cloudinary account", { status: 502 });
  }
  if (!chartUrl.pathname.includes(`/sripada-celebrities/${slug}/kundali-${rawStyle}-`)) {
    return new NextResponse("Chart asset does not match this celebrity and style", { status: 502 });
  }

  try {
    const upstream = await fetch(chartUrl, { cache: "no-store" });
    if (!upstream.ok) return new NextResponse("Cloudinary chart is unavailable", { status: 502 });
    const bytes = await upstream.arrayBuffer();
    const text = new TextDecoder().decode(bytes);
    if (!text.trimStart().startsWith("<svg") && !text.includes("<svg ")) {
      return new NextResponse("Cloudinary asset is not an SVG chart", { status: 502 });
    }
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Content-Disposition": `inline; filename="${slug}-${rawStyle}.svg"`,
        "X-Robots-Tag": "index, follow",
        "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
        "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Could not retrieve chart image", { status: 502 });
  }
}
