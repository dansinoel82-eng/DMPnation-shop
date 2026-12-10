import Notice from "@/components/Notice";
import { guard } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { saveSettings } from "./actions";

export const dynamic = "force-dynamic";

export default async function Parametres({ searchParams }: { searchParams: { ok?: string; erreur?: string } }) {
  await guard("owner");
  const s = await getSettings();
  return (
    <>
      <h1>Paramètres</h1>
      <Notice sp={searchParams} />
      <form action={saveSettings} className="panel formcol">
        <label>Nom de la boutique<input name="store_name" defaultValue={s.store_name} required /></label>
        <label>WhatsApp professionnel <small className="muted">— format international, chiffres seulement (ex. 229XXXXXXXX)</small>
          <input name="whatsapp" inputMode="numeric" defaultValue={s.whatsapp} /></label>
        <label>Zones de livraison <small className="muted">— une par ligne : Nom | frais en F CFA (0 pour gratuit)</small>
          <textarea name="zones" rows={5} defaultValue={s.delivery_zones.map(z => `${z.name} | ${z.fee}`).join("\n")} placeholder={"Ma zone | 0"} /></label>
        <label className="check"><input type="checkbox" name="pay_on_delivery" defaultChecked={s.pay_on_delivery} /> Proposer le paiement à la livraison</label>
        <button className="btn">Enregistrer</button>
      </form>
    </>
  );
}
