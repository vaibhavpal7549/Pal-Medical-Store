import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionFromCookies } from "@/lib/auth";
import { connectToDatabase, isDatabaseConfigured } from "@/lib/db";
import { logAuditEvent } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const session = await getSessionFromCookies();
    if (session && isDatabaseConfigured()) {
      await connectToDatabase();
      await logAuditEvent({
        actor: session,
        action: "LOGOUT",
        entityType: "AdminUser",
        entityId: session.sub,
        summary: `${session.name} logged out`,
        request,
      });
    }
  } catch {
    // Always clear cookie even if logging fails
  }

  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response);
  return response;
}
