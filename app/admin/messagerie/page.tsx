import ComingSoon from "@/components/ComingSoon";
import { guard } from "@/lib/auth";

export default async function Page() {
  await guard("messages.reply");
  return <ComingSoon title="Messagerie" step={7} text="Conversations privées avec les clients, notes vocales et pièces jointes." />;
}
