import { NextResponse } from "next/server";
import { requireApiAuth, hashPassword } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { AdminUser } from "@/lib/models";
import { adminUserCreateSchema } from "@/lib/validators";
import { logAuditEvent } from "@/lib/audit";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN"]);
  if (!auth.ok) return auth.response;

  try {
    await connectToDatabase();
    const users = await AdminUser.find()
      .select("name email role isActive lastLoginAt createdAt")
      .sort({ createdAt: 1 })
      .lean();

    return NextResponse.json({
      items: users.map((u) => ({
        id: String(u._id),
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: Boolean(u.isActive),
        lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : null,
        createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : null,
      })),
    });
  } catch (err) {
    console.error("GET /api/admin/users error:", err);
    return NextResponse.json({ error: "Failed to load users." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = adminUserCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid user data." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const email = parsed.data.email.toLowerCase();
    const existing = await AdminUser.findOne({ email }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "An admin user with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await AdminUser.create({
      name: parsed.data.name,
      email,
      passwordHash,
      role: parsed.data.role,
      isActive: parsed.data.isActive,
    });

    await logAuditEvent({
      actor: auth.user,
      action: "ADMIN_USER_CREATED",
      entityType: "AdminUser",
      entityId: String(created._id),
      summary: `Created ${created.role} user "${created.email}"`,
      request,
    });

    return NextResponse.json({ id: String(created._id) }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/users error:", err);
    return NextResponse.json({ error: "Failed to create user." }, { status: 500 });
  }
}
