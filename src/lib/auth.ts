import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_NAME, type AdminRole } from "./constants";
import { connectToDatabase, isDatabaseConfigured } from "./db";
import { AdminUser } from "./models";

export interface SessionPayload {
  sub: string;
  email: string;
  name: string;
  role: AdminRole;
}

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error(
      "JWT_SECRET is missing or shorter than 32 characters. Set a strong JWT_SECRET in your environment variables."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, 12);
}

export async function verifyPassword(
  plainPassword: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, hash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getJwtSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey());
    if (!payload.sub || !payload.email || !payload.role) return null;
    return {
      sub: String(payload.sub),
      email: String(payload.email),
      name: String(payload.name || "Admin"),
      role: payload.role as AdminRole,
    };
  } catch {
    return null;
  }
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 hours
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function extractTokenFromRequest(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = request.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${COOKIE_NAME}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(COOKIE_NAME.length + 1));
}

export async function requireApiAuth(
  request: Request,
  allowedRoles?: AdminRole[]
): Promise<
  | { ok: true; user: SessionPayload }
  | { ok: false; response: NextResponse }
> {
  if (!isDatabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Database is not configured. Add MONGODB_URI to environment variables." },
        { status: 503 }
      ),
    };
  }

  let token: string | null = null;
  try {
    token = extractTokenFromRequest(request);
  } catch {
    token = null;
  }

  if (!token) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  let session: SessionPayload | null = null;
  try {
    session = await verifySessionToken(token);
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication service misconfigured (check JWT_SECRET)." },
        { status: 500 }
      ),
    };
  }

  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid or expired session." }, { status: 401 }),
    };
  }

  // Re-verify account exists & is active in MongoDB
  try {
    await connectToDatabase();
    const dbUser = await AdminUser.findById(session.sub)
      .select("name email role isActive")
      .lean();

    if (!dbUser || !dbUser.isActive) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Account is inactive or no longer exists." },
          { status: 401 }
        ),
      };
    }

    const activeSession: SessionPayload = {
      sub: session.sub,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role,
    };

    if (allowedRoles && !allowedRoles.includes(activeSession.role)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Insufficient permissions for this action." },
          { status: 403 }
        ),
      };
    }

    return { ok: true, user: activeSession };
  } catch (err) {
    console.error("Auth check failed:", err);
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unable to verify session." },
        { status: 500 }
      ),
    };
  }
}

export function canAccessAdminSection(role: AdminRole, section: string): boolean {
  if (role === "SUPERADMIN") return true;
  if (role === "INVENTORY_MANAGER") {
    return ["dashboard", "medicines", "inventory", "stock-history", "qr-code"].includes(section);
  }
  if (role === "CONTENT_MANAGER") {
    return ["dashboard", "pharmacist", "licences", "store-settings", "qr-code"].includes(section);
  }
  return false;
}
