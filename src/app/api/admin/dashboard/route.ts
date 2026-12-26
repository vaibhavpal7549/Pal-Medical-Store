import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import {
  Medicine,
  Pharmacist,
  ComplianceDocument,
  StockUpdate,
  AuditLog,
} from "@/lib/models";
import { calculateWeeklyStockStatus } from "@/lib/compliance";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  try {
    await connectToDatabase();

    const [
      totalMedicines,
      availableMedicines,
      outOfStockMedicines,
      publishedMedicines,
      activePharmacists,
      verifiedPharmacists,
      totalLicences,
      verifiedLicences,
      expiringLicences,
      latestUpdate,
      recentUpdates,
      categoryBreakdown,
      recentActivities,
    ] = await Promise.all([
      Medicine.countDocuments({ isActive: true }),
      Medicine.countDocuments({ isActive: true, availability: "Available" }),
      Medicine.countDocuments({ isActive: true, availability: "Out of Stock" }),
      Medicine.countDocuments({ isActive: true, isPublished: true }),
      Pharmacist.countDocuments({ isActive: true }),
      Pharmacist.countDocuments({ isActive: true, isVerified: true }),
      ComplianceDocument.countDocuments(),
      ComplianceDocument.countDocuments({ isVerified: true }),
      ComplianceDocument.countDocuments({
        expiryDate: {
          $ne: null,
          $lte: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        },
      }),
      StockUpdate.findOne({ status: "PUBLISHED", publishedAt: { $ne: null } })
        .sort({ publishedAt: -1 })
        .lean(),
      StockUpdate.find({ status: "PUBLISHED", publishedAt: { $ne: null } })
        .sort({ publishedAt: -1 })
        .limit(8)
        .lean(),
      Medicine.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: "$category",
            total: { $sum: 1 },
            available: {
              $sum: { $cond: [{ $eq: ["$availability", "Available"] }, 1, 0] },
            },
            outOfStock: {
              $sum: {
                $cond: [{ $eq: ["$availability", "Out of Stock"] }, 1, 0],
              },
            },
          },
        },
        { $sort: { total: -1 } },
        { $limit: 8 },
      ]),
      AuditLog.find().sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    return NextResponse.json({
      stats: {
        totalMedicines,
        availableMedicines,
        outOfStockMedicines,
        publishedMedicines,
        activePharmacists,
        verifiedPharmacists,
        totalLicences,
        verifiedLicences,
        expiringLicences,
      },
      weeklyCompliance: calculateWeeklyStockStatus(
        latestUpdate?.publishedAt ?? null
      ),
      categoryBreakdown: categoryBreakdown.map((c) => ({
        category: String(c._id || "Other"),
        total: Number(c.total || 0),
        available: Number(c.available || 0),
        outOfStock: Number(c.outOfStock || 0),
      })),
      updateHistoryChart: [...recentUpdates].reverse().map((u) => ({
        date: u.publishedAt
          ? new Date(u.publishedAt).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
            })
          : "",
        total: u.totalRecords,
        available: u.availableCount,
        outOfStock: u.outOfStockCount,
      })),
      recentActivities: recentActivities.map((a) => ({
        id: String(a._id),
        actorName: a.actorName,
        actorRole: a.actorRole,
        action: a.action,
        entityType: a.entityType,
        summary: a.summary,
        createdAt: a.createdAt ? new Date(a.createdAt).toISOString() : "",
      })),
    });
  } catch (err) {
    console.error("GET /api/admin/dashboard error:", err);
    return NextResponse.json(
      { error: "Unable to load dashboard analytics." },
      { status: 500 }
    );
  }
}
