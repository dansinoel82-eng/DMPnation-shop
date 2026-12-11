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
        <b style={{ display: "block", margin: "6px 0 10px" }}>Informations de facturation</b>
        <label>Raison sociale ou nom commercial<input name="legal_name" defaultValue={s.legal_name} /></label>
        <label>Adresse<input name="address" defaultValue={s.address} /></label>
        <label>Téléphone affiché sur la facture<input name="phone" defaultValue={s.phone} /></label>
        <label>IFU (identifiant fiscal)<input name="ifu" defaultValue={s.ifu} /></label>
        <label>Mention en bas de facture <small className="muted">— conditions, remerciements…</small><textarea name="invoice_note" rows={3} defaultValue={s.invoice_note} /></label>
        <p className="muted">Fais vérifier avec ton comptable les mentions obligatoires de tes factures au Bénin (facturation normalisée de la DGI).</p>
        <label className="check"><input type="checkbox" name="pay_on_delivery" defaultChecked={s.pay_on_delivery} /> Proposer le paiement à la livraison</label>
        <button className="btn">Enregistrer</button>
      </form>
    </>
  );
}
