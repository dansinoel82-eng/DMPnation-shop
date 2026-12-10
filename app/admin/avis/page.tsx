import ComingSoon from "@/components/ComingSoon";
import { guard } from "@/lib/auth";

export default async function Page() {
  await guard("reviews.moderate");
  return <ComingSoon title="Avis" step={7} text="Modération des avis, réponses publiques et badge « achat vérifié »." />;
}
