import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Pharmacist } from "@/lib/models";
import {
  pharmacistSchema,
  validatePhotoDataUrl,
  parseSafeDate,
} from "@/lib/validators";
import { logAuditEvent } from "@/lib/audit";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "CONTENT_MANAGER"]);
  if (!auth.ok) return auth.response;

  try {
    await connectToDatabase();
    const docs = await Pharmacist.find()
      .sort({ isPrimary: -1, createdAt: -1 })
      .lean();

    return NextResponse.json({
      items: docs.map((d) => ({
        id: String(d._id),
        fullName: d.fullName,
        registrationNumber: d.registrationNumber,
        pharmacyCouncil: d.pharmacyCouncil,
        registrationValidUntil: d.registrationValidUntil
          ? new Date(d.registrationValidUntil).toISOString().slice(0, 10)
          : "",
        qualification: d.qualification || "",
        bio: d.bio || "",
        photoDataUrl: d.photoDataUrl || "",
        isVerified: Boolean(d.isVerified),
        isActive: Boolean(d.isActive),
        isPrimary: Boolean(d.isPrimary),
        updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : "",
      })),
    });
  } catch (err) {
    console.error("GET /api/admin/pharmacists error:", err);
    return NextResponse.json({ error: "Failed to load pharmacists." }, { status: 500 });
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

  const parsed = pharmacistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid pharmacist data." },
      { status: 400 }
    );
  }

  const photoCheck = validatePhotoDataUrl(parsed.data.photoDataUrl);
  if (!photoCheck.valid) {
    return NextResponse.json({ error: photoCheck.error }, { status: 400 });
  }

  try {
    await connectToDatabase();
    if (parsed.data.isPrimary) {
      await Pharmacist.updateMany({}, { isPrimary: false });
    }

    const doc = await Pharmacist.create({
      fullName: parsed.data.fullName,
      registrationNumber: parsed.data.registrationNumber,
      pharmacyCouncil: parsed.data.pharmacyCouncil,
      registrationValidUntil: parseSafeDate(parsed.data.registrationValidUntil),
      qualification: parsed.data.qualification,
      bio: parsed.data.bio,
      photoDataUrl: parsed.data.photoDataUrl,
      isVerified: Boolean(parsed.data.isVerified),
      isActive: Boolean(parsed.data.isActive),
      isPrimary: Boolean(parsed.data.isPrimary),
      updatedBy: auth.user.sub,
    });

    await logAuditEvent({
      actor: auth.user,
      action: "PHARMACIST_CREATED",
      entityType: "Pharmacist",
      entityId: String(doc._id),
      summary: `Added pharmacist "${doc.fullName}" (Verified: ${doc.isVerified ? "Yes" : "No"})`,
      request,
    });

    return NextResponse.json({ id: String(doc._id) }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/pharmacists error:", err);
    return NextResponse.json({ error: "Failed to save pharmacist." }, { status: 500 });
  }
}
