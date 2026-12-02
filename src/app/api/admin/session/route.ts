import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromRequest, isAdminAuthConfigured } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const configured = isAdminAuthConfigured();
  const session = getAdminSessionFromRequest(req);

  return NextResponse.json(
    {
      configured,
      authenticated: Boolean(session),
      username: session?.username || null,
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
    }
  );
}
