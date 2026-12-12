import { redirect } from "next/navigation";
import { celebrityDetailUrl } from "../celebrity-detail-url";

export default async function LegacyCelebrityDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(celebrityDetailUrl(slug));
}
