import { notFound, permanentRedirect } from "next/navigation";
import { celebrityDetailUrl, celebritySlugFromDetailPath } from "../celebrity-charts/celebrity-detail-url";

export default async function LegacyCelebrityDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug: oldPath } = await params;
  const slug = celebritySlugFromDetailPath(oldPath);
  if (!slug) notFound();
  permanentRedirect(celebrityDetailUrl(slug));
}
