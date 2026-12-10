import ComingSoon from "@/components/ComingSoon";
import { guard } from "@/lib/auth";

export default async function Page() {
  await guard("appointments.manage");
  return <ComingSoon title="Visions et agenda" step={4} text="Demandes de vision payées, validation, créneaux et rappels." />;
}
