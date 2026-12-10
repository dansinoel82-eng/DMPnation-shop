import ComingSoon from "@/components/ComingSoon";
import { guard } from "@/lib/auth";

export default async function Page() {
  await guard("owner");
  return <ComingSoon title="Fiches de vision" step={6} text="Fiches publiées aux clients, historique des versions et notes privées strictement séparées." />;
}
