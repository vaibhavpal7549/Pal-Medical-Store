import { NextResponse } from "next/server";
import { connectToDatabase, isDatabaseConfigured } from "@/lib/db";
import { Medicine, StockUpdate } from "@/lib/models";
import { calculateWeeklyStockStatus } from "@/lib/compliance";
import { STORE_DEFAULTS } from "@/lib/constants";

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().slice(0, 120);
  const category = (searchParams.get("category") || "").trim();
  const availability = (searchParams.get("availability") || "").trim();
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "12", 10) || 12));

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      dbConfigured: false,
      items: [],
      total: 0,
      page,
      limit,
      totalPages: 0,
      categories: [],
      weeklyCompliance: calculateWeeklyStockStatus(null),
      notice: STORE_DEFAULTS.availabilityNotice,
    });
  }

  try {
    await connectToDatabase();

    const filter: Record<string, unknown> = {
      isActive: true,
      isPublished: true,
    };

    if (category && category !== "all") {
      filter.category = category;
    }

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
        { composition: rx },
      ];
    }

    const [items, total, categories, latestUpdate] = await Promise.all([
      Medicine.find(filter)
        .select(
          "medicineName brandName genericName manufacturer category composition strength dosageForm mrp mrpVerified availability lastUpdatedAt updatedAt"
        )
        .sort({ medicineName: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Medicine.countDocuments(filter),
      Medicine.distinct("category", { isActive: true, isPublished: true }),
      StockUpdate.findOne({ status: "PUBLISHED", publishedAt: { $ne: null } })
        .sort({ publishedAt: -1 })
        .select("publishedAt")
        .lean(),
    ]);

    return NextResponse.json({
      dbConfigured: true,
      items: items.map((m) => ({
        id: String(m._id),
        medicineName: m.medicineName,
        brandName: m.brandName || "",
        genericName: m.genericName || "",
        manufacturer: m.manufacturer || "",
        category: m.category || "Other",
        composition: m.composition || "",
        strength: m.strength || "",
        dosageForm: m.dosageForm || "",
        mrp: m.mrpVerified ? m.mrp : null,
        mrpVerified: Boolean(m.mrpVerified),
        availability: m.availability,
        lastUpdatedAt: new Date(
          m.lastUpdatedAt || m.updatedAt || Date.now()
        ).toISOString(),
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      categories: (categories as string[]).sort(),
      weeklyCompliance: calculateWeeklyStockStatus(latestUpdate?.publishedAt ?? null),
      notice: STORE_DEFAULTS.availabilityNotice,
    });
  } catch (err) {
    console.error("GET /api/medicines error:", err);
    return NextResponse.json(
      { error: "Unable to load medicine inventory right now." },
      { status: 500 }
    );
  }
}
