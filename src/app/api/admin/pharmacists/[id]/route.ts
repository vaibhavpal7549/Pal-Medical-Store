import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Pharmacist } from "@/lib/models";
import {
  pharmacistPatchSchema,
  validatePhotoDataUrl,
  parseSafeDate,
} from "@/lib/validators";
import { logAuditEvent } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "CONTENT_MANAGER"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid pharmacist ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = pharmacistPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update data." },
      { status: 400 }
    );
  }

  if (parsed.data.photoDataUrl !== undefined) {
    const photoCheck = validatePhotoDataUrl(parsed.data.photoDataUrl);
    if (!photoCheck.valid) {
      return NextResponse.json({ error: photoCheck.error }, { status: 400 });
    }
  }

  try {
    await connectToDatabase();
    if (parsed.data.isPrimary) {
      await Pharmacist.updateMany({ _id: { $ne: id } }, { isPrimary: false });
    }

    const updatePayload: Record<string, unknown> = {
      updatedBy: auth.user.sub,
    };
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value !== undefined) {
        updatePayload[key] = value;
      }
    }
    if (parsed.data.registrationValidUntil !== undefined) {
      updatePayload.registrationValidUntil = parseSafeDate(
        parsed.data.registrationValidUntil
      );
    }

    const updated = await Pharmacist.findByIdAndUpdate(
      id,
      { $set: updatePayload },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Pharmacist not found." }, { status: 404 });
    }

    await logAuditEvent({
      actor: auth.user,
      action: "PHARMACIST_UPDATED",
      entityType: "Pharmacist",
      entityId: id,
      summary: `Updated pharmacist "${updated.fullName}" (Active: ${updated.isActive}, Verified: ${updated.isVerified})`,
      request,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/admin/pharmacists/[id] error:", err);
    return NextResponse.json({ error: "Failed to update pharmacist." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "CONTENT_MANAGER"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid pharmacist ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const deleted = await Pharmacist.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Pharmacist not found." }, { status: 404 });
    }

    await logAuditEvent({
      actor: auth.user,
      action: "PHARMACIST_DELETED",
      entityType: "Pharmacist",
      entityId: id,
      summary: `Deleted pharmacist record "${deleted.fullName}"`,
      request,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/pharmacists/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete pharmacist." }, { status: 500 });
  }
}
