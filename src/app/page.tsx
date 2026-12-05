import { getSessionUser } from "@/lib/auth";
import AppContainer from "@/components/AppContainer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  return <AppContainer initialUser={user} />;
}
