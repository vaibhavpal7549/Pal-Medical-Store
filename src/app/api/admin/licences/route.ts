import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { ComplianceDocument } from "@/lib/models";
import {
  licenceSchema,
  validateDocumentBase64,
  parseSafeDate,
} from "@/lib/validators";
import { logAuditEvent } from "@/lib/audit";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "CONTENT_MANAGER"]);
  if (!auth.ok) return auth.response;

  try {
    await connectToDatabase();
    // Never return raw base64 document payload in the list API
    const docs = await ComplianceDocument.find()
      .select("-documentBase64")
      .sort({ createdAt: -1 })
      .lean();

    const now = Date.now();
    return NextResponse.json({
      items: docs.map((d) => {
        const expiryMs = d.expiryDate ? new Date(d.expiryDate).getTime() : null;
        const daysToExpiry =
          expiryMs !== null
            ? Math.ceil((expiryMs - now) / (24 * 60 * 60 * 1000))
            : null;
        return {
          id: String(d._id),
          formType: d.formType,
          licenceNumber: d.licenceNumber,
          licenceHolder: d.licenceHolder,
          premisesAddress: d.premisesAddress,
          issuingAuthority: d.issuingAuthority || "",
          issueDate: d.issueDate ? new Date(d.issueDate).toISOString().slice(0, 10) : "",
          expiryDate: d.expiryDate ? new Date(d.expiryDate).toISOString().slice(0, 10) : "",
          daysToExpiry,
          isVerified: Boolean(d.isVerified),
          verifiedAt: d.verifiedAt ? new Date(d.verifiedAt).toISOString() : null,
          showOnPublicPage: Boolean(d.showOnPublicPage),
          notes: d.notes || "",
          hasDocument: Boolean(d.documentFileName),
          documentFileName: d.documentFileName || "",
          documentMimeType: d.documentMimeType || "",
        };
      }),
    });
  } catch (err) {
    console.error("GET /api/admin/licences error:", err);
    return NextResponse.json({ error: "Failed to load licences." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "CONTENT_MANAGER"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = licenceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid licence data." },
      { status: 400 }
    );
  }

  let cleanedBase64 = "";
  if (parsed.data.documentBase64) {
    const docCheck = validateDocumentBase64(
      parsed.data.documentMimeType,
      parsed.data.documentBase64
    );
    if (!docCheck.valid) {
      return NextResponse.json({ error: docCheck.error }, { status: 400 });
    }
    cleanedBase64 = docCheck.cleanedBase64 || "";
  }

  // Never automatically mark licences as verified unless explicitly checked by SUPERADMIN
  const canVerify = auth.user.role === "SUPERADMIN";
  const isVerified = canVerify ? Boolean(parsed.data.isVerified) : false;

  try {
    await connectToDatabase();
    const doc = await ComplianceDocument.create({
      formType: parsed.data.formType,
      licenceNumber: parsed.data.licenceNumber,
      licenceHolder: parsed.data.licenceHolder,
      premisesAddress: parsed.data.premisesAddress,
      issuingAuthority: parsed.data.issuingAuthority,
      issueDate: parseSafeDate(parsed.data.issueDate),
      expiryDate: parseSafeDate(parsed.data.expiryDate),
      isVerified,
      verifiedAt: isVerified ? new Date() : null,
      verifiedBy: isVerified ? auth.user.sub : null,
      showOnPublicPage: isVerified ? Boolean(parsed.data.showOnPublicPage) : false,
      notes: parsed.data.notes,
      documentFileName: cleanedBase64 ? parsed.data.documentFileName : "",
      documentMimeType: cleanedBase64 ? parsed.data.documentMimeType : "",
      documentBase64: cleanedBase64,
      documentUploadedAt: cleanedBase64 ? new Date() : null,
      updatedBy: auth.user.sub,
    });

    await logAuditEvent({
      actor: auth.user,
      action: "LICENCE_CREATED",
      entityType: "ComplianceDocument",
      entityId: String(doc._id),
      summary: `Added licence ${doc.formType} (${doc.licenceNumber}) — Verified: ${doc.isVerified}`,
      request,
    });

    return NextResponse.json({ id: String(doc._id) }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/licences error:", err);
    return NextResponse.json({ error: "Failed to save licence." }, { status: 500 });
  }
}
