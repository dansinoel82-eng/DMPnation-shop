import { NextResponse } from "next/server";
import { kkiapayConfigured, safeEqual, verifyTransaction } from "@/lib/kkiapay";
import { confirmKkiapay } from "@/lib/payments";

export const dynamic = "force-dynamic";

/** Notification serveur de KkiaPay : on revérifie toujours la transaction avant de rien modifier. */
export async function POST(req: Request) {
  if (!kkiapayConfigured()) return NextResponse.json({ ok: false }, { status: 503 });
  const sent = req.headers.get("x-kkiapay-secret") ?? "";
  if (!safeEqual(sent, process.env.KKIAPAY_SECRET ?? "")) return NextResponse.json({ ok: false }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.transactionId ?? "");
  if (!id) return NextResponse.json({ ok: true });
  const tx = await verifyTransaction(id);
  const number = tx?.state ?? (typeof body.stateData === "string" ? body.stateData : null);
  if (!tx || !number) return NextResponse.json({ ok: true });
  await confirmKkiapay(number, id);
  return NextResponse.json({ ok: true });
}
