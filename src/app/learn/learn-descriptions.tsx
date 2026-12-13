import { getPublicLearnDescription } from "../../lib/firebase-server";

export async function LearnDescription({ descriptionKey, fallback }: { descriptionKey: string; fallback: string }) {
  const saved = await getPublicLearnDescription(descriptionKey);
  const paragraphs = saved?.length ? saved : [fallback];
  return <>{paragraphs.map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>)}</>;
}
