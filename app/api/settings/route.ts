import { NextResponse } from "next/server";
import { kkiapayConfigured } from "@/lib/kkiapay";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await getSettings();
  return NextResponse.json({ whatsapp: s.whatsapp, pay_on_delivery: s.pay_on_delivery, delivery_zones: s.delivery_zones, online_payment: await kkiapayConfigured() });
}
