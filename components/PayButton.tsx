"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { F } from "@/lib/format";

type Props = { number: string; token: string; amount: number; publicKey: string; sandbox: boolean };

export default function PayButton({ number, token, amount, publicKey, sandbox }: Props) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const kk = useRef<typeof import("kkiapay") | null>(null);

  useEffect(() => () => { kk.current?.removeKkiapayListener("success"); kk.current?.removeKkiapayListener("failed"); }, []);

  async function pay() {
    setMsg(""); setBusy(true);
    try {
      const k = (kk.current ??= await import("kkiapay"));
      k.removeKkiapayListener("success"); k.removeKkiapayListener("failed");
      k.addKkiapayListener("success", async ({ transactionId }) => {
        setMsg("Vérification du paiement…");
        const res = await fetch("/api/payments/kkiapay/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ number, token, transactionId }) });
        const b = await res.json().catch(() => ({}));
        if (res.ok) router.refresh(); else setMsg(b.detail ?? "Le paiement n’a pas pu être confirmé.");
        setBusy(false);
      });
      k.addKkiapayListener("failed", () => { setMsg("Le paiement a échoué. Tu peux réessayer."); setBusy(false); });
      k.openKkiapayWidget({ amount, key: publicKey, api_key: publicKey, sandbox, data: number, reason: `Commande ${number}`, theme: "#1E6FD9" });
    } catch { setMsg("Le module de paiement n’a pas pu s’ouvrir. Réessaie."); setBusy(false); }
  }

  return (
    <div>
      <button className="btn full" onClick={pay} disabled={busy}>Payer {F(amount)} (Mobile Money ou carte)</button>
      {msg && <p className="err" role="status" style={{ marginTop: 10 }}>{msg}</p>}
      <p className="muted" style={{ marginTop: 8 }}>Paiement sécurisé par KkiaPay. Nous ne voyons jamais ton code PIN ni de code OTP.</p>
    </div>
  );
}
