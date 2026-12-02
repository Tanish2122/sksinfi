import crypto from "crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "sks_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

// In-memory rate limit store (best-effort brute-force protection per serverless instance)
const failedLoginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export interface AdminSession {
  username: string;
  exp: number;
}

function getConfiguredCredentials(): { username: string; password: string } | null {
  const username = (process.env.ADMIN_USERNAME || "").trim();
  const password = process.env.ADMIN_PASSWORD || "";
  if (!username || !password) {
    return null;
  }
  return { username, password };
}

export function isAdminAuthConfigured(): boolean {
  return getConfiguredCredentials() !== null;
}

function getSessionSecret(): string {
  const explicitSecret = (process.env.ADMIN_SESSION_SECRET || "").trim();
  if (explicitSecret.length >= 16) {
    return explicitSecret;
  }
  const creds = getConfiguredCredentials();
  if (!creds) {
    throw new Error("Admin authentication credentials are not configured.");
  }
  // Derive an instance-consistent signing secret when ADMIN_SESSION_SECRET is omitted
  return crypto
    .createHash("sha256")
    .update(`sksinfi-admin:${creds.username}:${creds.password}:${process.env.SUPABASE_SERVICE_ROLE_KEY || ""}`)
    .digest("hex");
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const creds = getConfiguredCredentials();
  if (!creds) return false;
  const userMatch = safeEqualStrings(username.trim(), creds.username);
  const passMatch = safeEqualStrings(password, creds.password);
  return userMatch && passMatch;
}

export function createSessionToken(username: string): string {
  const payload: AdminSession = {
    username,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): AdminSession | null {
  if (!token || !isAdminAuthConfigured()) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(encodedPayload)
      .digest("base64url");

    if (!safeEqualStrings(providedSig, expectedSig)) {
      return null;
    }

    const parsed = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8")) as AdminSession;
    if (!parsed?.username || typeof parsed.exp !== "number") {
      return null;
    }
    if (parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }

    const creds = getConfiguredCredentials();
    if (!creds || !safeEqualStrings(parsed.username, creds.username)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function getAdminSessionFromRequest(req: NextRequest): AdminSession | null {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function getServerAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function requireAdminAuth(
  req: NextRequest
): { session: AdminSession; response?: never } | { session?: never; response: NextResponse } {
  if (!isAdminAuthConfigured()) {
    return {
      response: NextResponse.json(
        { error: "Admin authentication is not configured on the server." },
        { status: 503 }
      ),
    };
  }

  const session = getAdminSessionFromRequest(req);
  if (!session) {
    return {
      response: NextResponse.json(
        { error: "Unauthorized. Please log in to the admin panel." },
        { status: 401 }
      ),
    };
  }

  return { session };
}

export function attachSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return req.headers.get("x-real-ip") || "unknown";
}

export function checkRateLimit(ip: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const entry = failedLoginAttempts.get(ip);
  if (!entry) return { allowed: true };

  if (now >= entry.resetAt) {
    failedLoginAttempts.delete(ip);
    return { allowed: true };
  }

  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  return { allowed: true };
}

export function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = failedLoginAttempts.get(ip);
  if (!entry || now >= entry.resetAt) {
    failedLoginAttempts.set(ip, { count: 1, resetAt: now + LOCKOUT_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearFailedLogins(ip: string): void {
  failedLoginAttempts.delete(ip);
}
