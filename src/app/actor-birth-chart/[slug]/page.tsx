import { redirect } from "next/navigation";
import { celebrityDetailUrl } from "../../celebrity-charts/celebrity-detail-url";

export default async function LegacyActorBirthChart({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(celebrityDetailUrl(slug));
}
