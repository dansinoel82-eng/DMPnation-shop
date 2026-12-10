import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const s = await requireRole("proprietaire", "secretaire");
  return s instanceof NextResponse ? s : NextResponse.json({ admin: true, role: s.role });
}
