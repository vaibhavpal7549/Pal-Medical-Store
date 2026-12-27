import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Medicine } from "@/lib/models";
import { medicinePatchSchema } from "@/lib/validators";
import { logAuditEvent } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "INVENTORY_MANAGER"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid medicine ID." }, { status: 400 });
  }

  await connectToDatabase();
  const doc = await Medicine.findById(id).lean();
  if (!doc) {
    return NextResponse.json({ error: "Medicine not found." }, { status: 404 });
  }
  return NextResponse.json({ item: { ...doc, id: String(doc._id) } });
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "INVENTORY_MANAGER"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid medicine ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = medicinePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const updatePayload: Record<string, unknown> = {
      lastUpdatedAt: new Date(),
      updatedBy: auth.user.sub,
    };
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value !== undefined) {
        updatePayload[key] = value;
      }
    }

    const updated = await Medicine.findByIdAndUpdate(
      id,
      { $set: updatePayload },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Medicine not found." }, { status: 404 });
    }

    await logAuditEvent({
      actor: auth.user,
      action: "MEDICINE_UPDATED",
      entityType: "Medicine",
      entityId: id,
      summary: `Updated medicine "${updated.medicineName}" (${updated.availability})`,
      request,
    });

    return NextResponse.json({ item: { ...updated, id: String(updated._id) } });
  } catch (err) {
    console.error("PATCH /api/admin/medicines/[id] error:", err);
    return NextResponse.json({ error: "Failed to update medicine." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "INVENTORY_MANAGER"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid medicine ID." }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const hardDelete = searchParams.get("hard") === "true";

  try {
    await connectToDatabase();
    if (hardDelete && auth.user.role !== "SUPERADMIN") {
      return NextResponse.json(
        { error: "Only SUPERADMIN can permanently delete medicines." },
        { status: 403 }
      );
    }

    if (hardDelete) {
      const deleted = await Medicine.findByIdAndDelete(id).lean();
      if (!deleted) {
        return NextResponse.json({ error: "Medicine not found." }, { status: 404 });
      }
      await logAuditEvent({
        actor: auth.user,
        action: "MEDICINE_DELETED",
        entityType: "Medicine",
        entityId: id,
        summary: `Permanently deleted medicine "${deleted.medicineName}"`,
        request,
      });
      return NextResponse.json({ ok: true });
    }

    const deactivated = await Medicine.findByIdAndUpdate(
      id,
      { isActive: false, isPublished: false, updatedBy: auth.user.sub },
      { new: true }
    ).lean();
    if (!deactivated) {
      return NextResponse.json({ error: "Medicine not found." }, { status: 404 });
    }
    await logAuditEvent({
      actor: auth.user,
      action: "MEDICINE_DEACTIVATED",
      entityType: "Medicine",
      entityId: id,
      summary: `Deactivated medicine "${deactivated.medicineName}"`,
      request,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/medicines/[id] error:", err);
    return NextResponse.json({ error: "Failed to remove medicine." }, { status: 500 });
  }
}
