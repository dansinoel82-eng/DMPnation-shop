import { NextResponse } from "next/server";
import { z } from "zod";
import { fail } from "@/lib/auth";
import { kkiapayConfigured } from "@/lib/kkiapay";
import { confirmKkiapay } from "@/lib/payments";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!(await kkiapayConfigured())) return fail("Le paiement en ligne n’est pas activé.", 503);
  const p = z.object({ number: z.string().max(20), token: z.string().max(64), transactionId: z.string().min(3).max(100) }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return fail("Requête invalide.", 422);
  const r = await confirmKkiapay(p.data.number, p.data.transactionId, p.data.token);
  return r.ok ? NextResponse.json({ ok: true }) : fail(r.message, r.code);
}
