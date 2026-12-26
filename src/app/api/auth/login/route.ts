import { NextResponse } from "next/server";
import { connectToDatabase, isDatabaseConfigured } from "@/lib/db";
import { AdminUser } from "@/lib/models";
import {
  verifyPassword,
  signSessionToken,
  setSessionCookie,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { logAuditEvent } from "@/lib/audit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again in 15 minutes." },
      { status: 429 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Database is not configured yet. Please add MONGODB_URI and JWT_SECRET to environment variables.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid credentials." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const email = parsed.data.email.toLowerCase();
    const user = await AdminUser.findOne({ email }).select("+passwordHash");

    if (!user || !user.isActive) {
      await logAuditEvent({
        action: "LOGIN_FAILED",
        entityType: "AdminUser",
        summary: `Failed login attempt for ${email}`,
        request,
      });
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!isValid) {
      await logAuditEvent({
        action: "LOGIN_FAILED",
        entityType: "AdminUser",
        entityId: String(user._id),
        summary: `Invalid password attempt for ${email}`,
        request,
      });
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const session = {
      sub: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
    };

    const token = await signSessionToken(session);
    user.lastLoginAt = new Date();
    await user.save();

    await logAuditEvent({
      actor: session,
      action: "LOGIN_SUCCESS",
      entityType: "AdminUser",
      entityId: session.sub,
      summary: `${user.name} (${user.role}) logged in`,
      request,
    });

    const response = NextResponse.json({
      user: {
        id: session.sub,
        name: session.name,
        email: session.email,
        role: session.role,
      },
    });
    setSessionCookie(response, token);
    return response;
  } catch (err) {
    console.error("Login error:", err);
    const message =
      err instanceof Error && err.message.includes("JWT_SECRET")
        ? "Server authentication secret (JWT_SECRET) is not configured properly."
        : "Login failed. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
