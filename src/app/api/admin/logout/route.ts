import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function POST() {
  const res = NextResponse.json(
    { success: true },
    {
      status: 200,
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
    }
  );
  clearSessionCookie(res);
  return res;
}
