import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Medicine } from "@/lib/models";
import { medicineSchema } from "@/lib/validators";
import { logAuditEvent } from "@/lib/audit";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "INVENTORY_MANAGER"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().slice(0, 120);
  const category = (searchParams.get("category") || "").trim();
  const availability = (searchParams.get("availability") || "").trim();
  const includeInactive = searchParams.get("includeInactive") === "true";
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20", 10) || 20));

  try {
    await connectToDatabase();

    const filter: Record<string, unknown> = {};
    if (!includeInactive) filter.isActive = true;
    if (category && category !== "all") filter.category = category;
    if (availability === "Available" || availability === "Out of Stock") {
      filter.availability = availability;
    }
    if (q) {
      const rx = new RegExp(escapeRegex(q), "i");
      filter.$or = [
        { medicineName: rx },
        { brandName: rx },
        { genericName: rx },
        { manufacturer: rx },
      ];
    }

    const [items, total] = await Promise.all([
      Medicine.find(filter)
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Medicine.countDocuments(filter),
    ]);

    return NextResponse.json({
      items: items.map((m) => ({
        id: String(m._id),
        medicineName: m.medicineName,
        brandName: m.brandName || "",
        genericName: m.genericName || "",
        manufacturer: m.manufacturer || "",
        category: m.category || "Other",
        composition: m.composition || "",
        strength: m.strength || "",
        dosageForm: m.dosageForm || "Tablet",
        mrp: m.mrp ?? null,
        mrpVerified: Boolean(m.mrpVerified),
        availability: m.availability,
        isPublished: Boolean(m.isPublished),
        isActive: Boolean(m.isActive),
        notes: m.notes || "",
        lastUpdatedAt: new Date(
          m.lastUpdatedAt || m.updatedAt || Date.now()
        ).toISOString(),
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("GET /api/admin/medicines error:", err);
    return NextResponse.json({ error: "Failed to load medicines." }, { status: 500 });
  }
}

function looksCleanOcrText(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  // Reject strings with excessive non-alphanumeric symbol noise (typical blurry OCR)
  const noiseChars = (trimmed.match(/[^A-Za-z0-9\s.,+\-/()%&':]/g) || []).length;
  if (noiseChars / trimmed.length > 0.12) return false;
  // Require at least 2 consecutive letters
  if (!/[A-Za-z]{2,}/.test(trimmed)) return false;
  return true;
}

const MIN_OVERWRITE_CONFIDENCE = 72;
const MIN_MRP_OVERWRITE_CONFIDENCE = 78;

export async function POST(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "INVENTORY_MANAGER"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = medicineSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid medicine data." },
      { status: 400 }
    );
  }

  const rawBody =
    typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)
      : {};
  const upsertByName = rawBody.upsertByName === true;
  const scanEngine =
    rawBody.scanEngine === "client_ocr" || rawBody.scanEngine === "vision_ai"
      ? rawBody.scanEngine
      : null;
  const scanConfidence =
    typeof rawBody.scanConfidence === "number" &&
    Number.isFinite(rawBody.scanConfidence)
      ? rawBody.scanConfidence
      : null;

  try {
    await connectToDatabase();

    if (upsertByName) {
      const nameRx = new RegExp(`^${escapeRegex(parsed.data.medicineName.trim())}$`, "i");
      const orConditions: Record<string, unknown>[] = [{ medicineName: nameRx }];

      if (parsed.data.brandName.trim() && parsed.data.strength.trim()) {
        orConditions.push({
          brandName: new RegExp(`^${escapeRegex(parsed.data.brandName.trim())}$`, "i"),
          strength: new RegExp(`^${escapeRegex(parsed.data.strength.trim())}$`, "i"),
        });
      }

      const existing = await Medicine.findOne({ $or: orConditions });
      if (existing) {
        // Protect existing verified/good record from blurry or low-confidence OCR scans
        if (
          scanEngine === "client_ocr" &&
          scanConfidence !== null &&
          scanConfidence < MIN_OVERWRITE_CONFIDENCE
        ) {
          return NextResponse.json(
            {
              error: `Scan is blurry/low confidence (${Math.round(
                scanConfidence
              )}%). Existing data for "${existing.medicineName}" was kept unchanged. Please retake a clearer photo.`,
              existingProtected: true,
              existingName: existing.medicineName,
            },
            { status: 409 }
          );
        }

        const updatedFields: string[] = [];

        if (looksCleanOcrText(parsed.data.brandName)) {
          existing.brandName = parsed.data.brandName.trim();
          updatedFields.push("brandName");
        }
        if (looksCleanOcrText(parsed.data.genericName)) {
          existing.genericName = parsed.data.genericName.trim();
          updatedFields.push("genericName");
        }
        if (looksCleanOcrText(parsed.data.manufacturer)) {
          existing.manufacturer = parsed.data.manufacturer.trim();
          updatedFields.push("manufacturer");
        }
        if (looksCleanOcrText(parsed.data.composition)) {
          existing.composition = parsed.data.composition.trim();
          updatedFields.push("composition");
        }
        if (
          parsed.data.strength.trim() &&
          /\d/.test(parsed.data.strength) &&
          /(mg|mcg|g|gm|ml|iu|%)/i.test(parsed.data.strength)
        ) {
          existing.strength = parsed.data.strength.trim();
          updatedFields.push("strength");
        }
        if (parsed.data.category && parsed.data.category !== "Other") {
          existing.category = parsed.data.category;
          updatedFields.push("category");
        }
        if (parsed.data.dosageForm) {
          existing.dosageForm = parsed.data.dosageForm;
          updatedFields.push("dosageForm");
        }

        // Only overwrite an existing non-null MRP when scan quality is high
        const canOverwriteMrp =
          parsed.data.mrp !== null &&
          parsed.data.mrp > 0 &&
          (existing.mrp === null ||
            scanEngine === "vision_ai" ||
            scanConfidence === null ||
            scanConfidence >= MIN_MRP_OVERWRITE_CONFIDENCE);

        if (canOverwriteMrp) {
          existing.mrp = parsed.data.mrp;
          existing.mrpVerified = Boolean(parsed.data.mrpVerified);
          updatedFields.push("mrp");
        }

        existing.availability = parsed.data.availability;
        existing.isActive = true;
        if (parsed.data.isPublished) {
          existing.isPublished = true;
        }
        if (parsed.data.notes.trim()) {
          existing.notes = parsed.data.notes.trim();
        }
        existing.lastUpdatedAt = new Date();
        existing.updatedBy = auth.user.sub as unknown as typeof existing.updatedBy;
        await existing.save();

        await logAuditEvent({
          actor: auth.user,
          action: "MEDICINE_UPDATED",
          entityType: "Medicine",
          entityId: String(existing._id),
          summary: `Updated existing medicine "${existing.medicineName}" via scanner (fields: ${
            updatedFields.join(", ") || "availability"
          }, MRP: ${existing.mrp !== null ? `₹${existing.mrp}` : "—"})`,
          request,
        });

        return NextResponse.json(
          {
            id: String(existing._id),
            updated: true,
            mrpKeptExisting:
              parsed.data.mrp !== null && !canOverwriteMrp && existing.mrp !== null,
            item: existing,
          },
          { status: 200 }
        );
      }
    }

    const doc = await Medicine.create({
      ...parsed.data,
      lastUpdatedAt: new Date(),
      updatedBy: auth.user.sub,
    });

    await logAuditEvent({
      actor: auth.user,
      action: "MEDICINE_CREATED",
      entityType: "Medicine",
      entityId: String(doc._id),
      summary: `Added medicine "${doc.medicineName}" (${doc.availability})`,
      request,
    });

    return NextResponse.json(
      { id: String(doc._id), updated: false, item: doc },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/medicines error:", err);
    return NextResponse.json({ error: "Failed to create medicine." }, { status: 500 });
  }
}
