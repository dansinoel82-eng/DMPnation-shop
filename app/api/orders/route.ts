import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/lib/db";
import { audit, fail, getSession } from "@/lib/auth";
import { kkiapayConfigured } from "@/lib/kkiapay";
import { getSettings } from "@/lib/settings";
import { rateLimit } from "@/lib/ratelimit";

const Body = z.object({
  name: z.string().trim().min(2), phone: z.string().trim().regex(/^[+\d][\d\s.-]{7,}$/),
  address: z.string().trim().min(3), notes: z.string().trim().max(300).optional(),
  zone: z.string(), payment: z.enum(["livraison", "a_convenir", "kkiapay"]),
  items: z.array(z.object({ variantId: z.string().uuid(), qty: z.number().int().min(1).max(99) })).min(1).max(50),
});

export async function POST(req: Request) {
  if (!(await rateLimit("order", 20, 3600))) return fail("Trop de commandes en peu de temps. Réessaie plus tard.", 429);
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return fail("Vérifie ton nom, ton téléphone et ton adresse.", 422);
  const b = p.data, st = await getSettings();
  const zone = st.delivery_zones.find(z => z.name === b.zone);
  if (!zone) return fail("Choisis une zone de livraison.", 422);
  if (b.payment === "livraison" && !st.pay_on_delivery) return fail("Le paiement à la livraison n’est pas proposé.", 422);
  if (b.payment === "kkiapay" && !(await kkiapayConfigured())) return fail("Le paiement en ligne n’est pas activé.", 422);
  const s = await getSession();
  try {
    const [r] = await sql`SELECT create_order(${s?.id ?? null}, ${b.name}, ${b.phone}, ${b.address}, ${b.notes ?? ""},
      ${zone.name}, ${zone.fee}, ${b.payment}, ${JSON.stringify(b.items)}::jsonb) AS o`;
    await audit(s?.id ?? null, "order_created", "orders", r.o.number);
    return NextResponse.json(r.o, { status: 201 });
  } catch (e) {
    const m = (e as Error).message ?? "";
    const known = /stock|panier|disponible|Quantité/i.test(m);
    return fail(known ? m : "La commande n’a pas pu être enregistrée. Réessaie.", /stock|disponible/i.test(m) ? 409 : known ? 422 : 500);
  }
}
