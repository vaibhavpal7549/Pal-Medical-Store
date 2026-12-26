import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { ComplianceDocument } from "@/lib/models";
import { logAuditEvent } from "@/lib/audit";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * Private admin-only endpoint to download supporting licence documents.
 * Public pages and unauthenticated users can NEVER access this file.
 */
export async function GET(request: Request, context: RouteContext) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "CONTENT_MANAGER"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid licence ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const doc = await ComplianceDocument.findById(id)
      .select("+documentBase64 documentFileName documentMimeType licenceNumber")
      .lean();

    if (!doc || !doc.documentBase64) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    const buffer = Buffer.from(doc.documentBase64, "base64");
    const safeName = (doc.documentFileName || "compliance-document").replace(
      /[^A-Za-z0-9._-]/g,
      "_"
    );

    await logAuditEvent({
      actor: auth.user,
      action: "LICENCE_DOCUMENT_DOWNLOADED",
      entityType: "ComplianceDocument",
      entityId: id,
      summary: `Downloaded private document for licence ${doc.licenceNumber}`,
      request,
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": doc.documentMimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("GET /api/admin/licences/[id]/document error:", err);
    return NextResponse.json(
      { error: "Failed to download document." },
      { status: 500 }
    );
  }
}
