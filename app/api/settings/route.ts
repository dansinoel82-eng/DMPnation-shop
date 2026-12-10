import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";

export async function GET() {
  const s = await getSettings();
  return NextResponse.json({ whatsapp: s.whatsapp, pay_on_delivery: s.pay_on_delivery, delivery_zones: s.delivery_zones });
}
