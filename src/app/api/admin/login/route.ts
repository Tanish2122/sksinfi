import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  checkRateLimit,
  clearFailedLogins,
  createSessionToken,
  getClientIp,
  isAdminAuthConfigured,
  recordFailedLogin,
  verifyAdminCredentials,
} from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    if (!isAdminAuthConfigured()) {
      return NextResponse.json(
        {
          error:
            "Admin credentials are not configured. Set ADMIN_USERNAME and ADMIN_PASSWORD in your environment variables.",
        },
        { status: 503 }
      );
    }

    const ip = getClientIp(req);
    const rateCheck = checkRateLimit(ip);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Try again in ${Math.ceil(
            (rateCheck.retryAfterSeconds || 60) / 60
          )} minute(s).`,
        },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const username = typeof body?.username === "string" ? body.username.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Admin ID and password are required." },
        { status: 400 }
      );
    }

    if (!verifyAdminCredentials(username, password)) {
      recordFailedLogin(ip);
      return NextResponse.json(
        { error: "Invalid Admin ID or password." },
        { status: 401 }
      );
    }

    clearFailedLogins(ip);
    const token = createSessionToken(username);
    const res = NextResponse.json(
      { success: true, username },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
      }
    );
    attachSessionCookie(res, token);
    return res;
  } catch (err: any) {
    console.error("Admin login error:", err);
    return NextResponse.json(
      { error: "Login failed due to a server error." },
      { status: 500 }
    );
  }
}
