import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth, hashPassword } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { AdminUser } from "@/lib/models";
import { adminUserUpdateSchema } from "@/lib/validators";
import { logAuditEvent } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiAuth(request, ["SUPERADMIN"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = adminUserUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update data." },
      { status: 400 }
    );
  }

  if (id === auth.user.sub && parsed.data.isActive === false) {
    return NextResponse.json(
      { error: "You cannot deactivate your own account." },
      { status: 400 }
    );
  }

  if (id === auth.user.sub && parsed.data.role && parsed.data.role !== "SUPERADMIN") {
    return NextResponse.json(
      { error: "You cannot downgrade your own SUPERADMIN role." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const updatePayload: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) updatePayload.name = parsed.data.name;
    if (parsed.data.role !== undefined) updatePayload.role = parsed.data.role;
    if (parsed.data.isActive !== undefined) updatePayload.isActive = parsed.data.isActive;
    if (parsed.data.password) {
      updatePayload.passwordHash = await hashPassword(parsed.data.password);
    }

    const updated = await AdminUser.findByIdAndUpdate(id, updatePayload, {
      new: true,
    })
      .select("name email role isActive")
      .lean();

    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    await logAuditEvent({
      actor: auth.user,
      action: "ADMIN_USER_UPDATED",
      entityType: "AdminUser",
      entityId: id,
      summary: `Updated user "${updated.email}" (Role: ${updated.role}, Active: ${updated.isActive})`,
      request,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/admin/users/[id] error:", err);
    return NextResponse.json({ error: "Failed to update user." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireApiAuth(request, ["SUPERADMIN"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }
  if (id === auth.user.sub) {
    return NextResponse.json(
      { error: "You cannot delete your own account." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const deleted = await AdminUser.findByIdAndDelete(id).select("email").lean();
    if (!deleted) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    await logAuditEvent({
      actor: auth.user,
      action: "ADMIN_USER_DELETED",
      entityType: "AdminUser",
      entityId: id,
      summary: `Deleted admin user "${deleted.email}"`,
      request,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/users/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete user." }, { status: 500 });
  }
}
