import { NextResponse } from "next/server";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const source = new URL(request.url);
  return NextResponse.redirect(new URL(`/actor-birth-chart/${slug}/portrait.jpg${source.search}`, source), 308);
}
