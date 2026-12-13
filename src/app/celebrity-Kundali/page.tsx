import CelebrityChartsPage from "../celebrity-charts/directory-page";
import { getPublicCelebrityProfiles } from "../../lib/firebase-server";

export const dynamic = "force-dynamic";

export default async function CelebrityDirectoryPage() {
	const profiles = await getPublicCelebrityProfiles();
	return <CelebrityChartsPage initialProfiles={profiles} />;
}
