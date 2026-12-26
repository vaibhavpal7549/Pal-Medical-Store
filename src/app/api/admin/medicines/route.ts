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

  try {
    await connectToDatabase();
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

    return NextResponse.json({ id: String(doc._id), item: doc }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/medicines error:", err);
    return NextResponse.json({ error: "Failed to create medicine." }, { status: 500 });
  }
}
