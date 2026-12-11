import Notice from "@/components/Notice";
import { guard } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { headers } from "next/headers";
import { sql } from "@/lib/db";
import { getKkiapayConfig, KKIAPAY_SETTING } from "@/lib/kkiapay";
import { savePayments, saveSettings } from "./actions";

export const dynamic = "force-dynamic";

export default async function Parametres({ searchParams: searchParamsP }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const searchParams = await searchParamsP;
  await guard("owner");
  const s = await getSettings();
  const cfg = await getKkiapayConfig();
  const [stored] = await sql`SELECT value FROM settings WHERE key = ${KKIAPAY_SETTING}`;
  const saved = (stored?.value ?? {}) as { public_key?: string; sandbox?: boolean };
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const mode = cfg ? (cfg.sandbox ? "test" : "live") : "test";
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

      <section id="paiements" className="panel formcol" style={{ marginTop: 18 }}>
        <h2 style={{ margin: 0 }}>Paiements en ligne</h2>
        <p className="muted">Colle ici les clés de ton agrégateur de paiement pour encaisser par Mobile Money ou carte. Plus besoin de toucher à Vercel : c’est pris en compte tout de suite.</p>
        <p>
          <span className={`badge`}>KkiaPay : {cfg ? (cfg.sandbox ? "actif (mode test)" : "actif (paiements réels)") : "non configuré"}</span>
          {cfg?.source === "env" && <small className="muted"> — clés lues depuis les variables Vercel ; celles saisies ci-dessous auront la priorité.</small>}
        </p>
        <form action={savePayments} className="formcol">
          <b>KkiaPay</b>
          <label>Clé publique <small className="muted">— kkiapay.me → Développeurs → Clé publique</small>
            <input name="public_key" defaultValue={saved.public_key ?? ""} autoComplete="off" spellCheck={false} placeholder="Colle la clé publique" /></label>
          <label>Clé privée {saved.public_key && <small className="muted">— enregistrée (masquée). Laisse vide pour la conserver.</small>}
            <input name="private_key" type="password" autoComplete="new-password" spellCheck={false} placeholder={saved.public_key ? "••••••••••••" : "Colle la clé privée"} /></label>
          <label>Clé secrète (secret hash) {saved.public_key && <small className="muted">— enregistrée (masquée). Laisse vide pour la conserver.</small>}
            <input name="secret_key" type="password" autoComplete="new-password" spellCheck={false} placeholder={saved.public_key ? "••••••••••••" : "Colle la clé secrète"} /></label>
          <label>Mode
            <select name="mode" defaultValue={mode}>
              <option value="test">Test (faux paiements, aucun argent réel)</option>
              <option value="live">Production (vrais paiements)</option>
            </select></label>
          <p className="muted">Dans le tableau de bord KkiaPay, ajoute cette URL de notification (webhook) avec la même clé secrète comme « secret hash » :<br />
            <code style={{ wordBreak: "break-all", userSelect: "all" }}>{origin}/api/payments/kkiapay/webhook</code></p>
          <label className="check"><input type="checkbox" name="clear" /> Effacer les clés enregistrées ici (désactive le paiement en ligne)</label>
          <button className="btn">Enregistrer les clés de paiement</button>
          <small className="muted">Les clés privée et secrète sont chiffrées avant d’être enregistrées et ne sont jamais réaffichées. Seul le propriétaire peut les modifier. Si tu changes <code>AUTH_SECRET</code> sur Vercel, il faudra les ressaisir.</small>
        </form>
        <small className="muted">Autres agrégateurs (FedaPay, CinetPay…) : pas encore branchés au paiement de la boutique. Dis-moi lequel tu veux et je l’ajoute ici.</small>
      </section>
    </>
  );
}
