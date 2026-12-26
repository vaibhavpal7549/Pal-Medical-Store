import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { ComplianceDocument } from "@/lib/models";
import {
  licenceSchema,
  validateDocumentBase64,
  parseSafeDate,
} from "@/lib/validators";
import { logAuditEvent } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "CONTENT_MANAGER"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid licence ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = licenceSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid licence data." },
      { status: 400 }
    );
  }

  const updatePayload: Record<string, unknown> = {
    updatedBy: auth.user.sub,
  };

  for (const field of [
    "formType",
    "licenceNumber",
    "licenceHolder",
    "premisesAddress",
    "issuingAuthority",
    "notes",
  ] as const) {
    if (parsed.data[field] !== undefined) {
      updatePayload[field] = parsed.data[field];
    }
  }

  if (parsed.data.issueDate !== undefined) {
    updatePayload.issueDate = parseSafeDate(parsed.data.issueDate);
  }
  if (parsed.data.expiryDate !== undefined) {
    updatePayload.expiryDate = parseSafeDate(parsed.data.expiryDate);
  }

  if (parsed.data.documentBase64) {
    const docCheck = validateDocumentBase64(
      parsed.data.documentMimeType || "",
      parsed.data.documentBase64
    );
    if (!docCheck.valid) {
      return NextResponse.json({ error: docCheck.error }, { status: 400 });
    }
    updatePayload.documentBase64 = docCheck.cleanedBase64 || "";
    updatePayload.documentFileName = parsed.data.documentFileName || "document";
    updatePayload.documentMimeType = parsed.data.documentMimeType || "";
    updatePayload.documentUploadedAt = new Date();
  }

  // Verification is strictly controlled by SUPERADMIN
  if (parsed.data.isVerified !== undefined) {
    if (auth.user.role !== "SUPERADMIN") {
      return NextResponse.json(
        { error: "Only SUPERADMIN can verify or unverify drug licences." },
        { status: 403 }
      );
    }
    updatePayload.isVerified = Boolean(parsed.data.isVerified);
    updatePayload.verifiedAt = parsed.data.isVerified ? new Date() : null;
    updatePayload.verifiedBy = parsed.data.isVerified ? auth.user.sub : null;
    if (!parsed.data.isVerified) {
      updatePayload.showOnPublicPage = false;
    }
  }

  if (parsed.data.showOnPublicPage !== undefined) {
    updatePayload.showOnPublicPage = Boolean(parsed.data.showOnPublicPage);
  }

  try {
    await connectToDatabase();
    const existing = await ComplianceDocument.findById(id).select("isVerified").lean();
    if (!existing) {
      return NextResponse.json({ error: "Licence not found." }, { status: 404 });
    }

    const willBeVerified =
      updatePayload.isVerified !== undefined
        ? Boolean(updatePayload.isVerified)
        : Boolean(existing.isVerified);

    if (updatePayload.showOnPublicPage === true && !willBeVerified) {
      return NextResponse.json(
        { error: "Only verified licences can be displayed publicly." },
        { status: 400 }
      );
    }

    const updated = await ComplianceDocument.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    })
      .select("-documentBase64")
      .lean();

    await logAuditEvent({
      actor: auth.user,
      action:
        parsed.data.isVerified !== undefined
          ? parsed.data.isVerified
            ? "LICENCE_VERIFIED"
            : "LICENCE_UNVERIFIED"
          : "LICENCE_UPDATED",
      entityType: "ComplianceDocument",
      entityId: id,
      summary: `Updated licence ${updated?.formType} (${updated?.licenceNumber})`,
      request,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/admin/licences/[id] error:", err);
    return NextResponse.json({ error: "Failed to update licence." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireApiAuth(request, ["SUPERADMIN"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid licence ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const deleted = await ComplianceDocument.findByIdAndDelete(id)
      .select("formType licenceNumber")
      .lean();
    if (!deleted) {
      return NextResponse.json({ error: "Licence not found." }, { status: 404 });
    }

    await logAuditEvent({
      actor: auth.user,
      action: "LICENCE_DELETED",
      entityType: "ComplianceDocument",
      entityId: id,
      summary: `Deleted licence ${deleted.formType} (${deleted.licenceNumber})`,
      request,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/licences/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete licence." }, { status: 500 });
  }
}
