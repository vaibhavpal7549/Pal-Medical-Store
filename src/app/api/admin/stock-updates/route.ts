import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Medicine, StockUpdate } from "@/lib/models";
import { calculateWeeklyStockStatus } from "@/lib/compliance";
import { logAuditEvent } from "@/lib/audit";

const publishSchema = z.object({
  summary: z.string().trim().min(3).max(500).optional(),
  updateType: z.enum(["MANUAL", "WEEKLY_PUBLISH"]).optional().default("WEEKLY_PUBLISH"),
});

export async function GET(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "INVENTORY_MANAGER"]);
  if (!auth.ok) return auth.response;

  try {
    await connectToDatabase();
    const updates = await StockUpdate.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const latestPublished = updates.find(
      (u) => u.status === "PUBLISHED" && u.publishedAt
    );

    return NextResponse.json({
      weeklyCompliance: calculateWeeklyStockStatus(
        latestPublished?.publishedAt ?? null
      ),
      items: updates.map((u) => ({
        id: String(u._id),
        updateType: u.updateType,
        summary: u.summary,
        totalRecords: u.totalRecords,
        availableCount: u.availableCount,
        outOfStockCount: u.outOfStockCount,
        addedCount: u.addedCount,
        updatedCount: u.updatedCount,
        status: u.status,
        fileName: u.fileName || "",
        performedByName: u.performedByName || "Admin",
        publishedAt: u.publishedAt ? new Date(u.publishedAt).toISOString() : null,
        nextDueAt: u.nextDueAt ? new Date(u.nextDueAt).toISOString() : null,
        createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : null,
      })),
    });
  } catch (err) {
    console.error("GET /api/admin/stock-updates error:", err);
    return NextResponse.json(
      { error: "Failed to load stock update history." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "INVENTORY_MANAGER"]);
  if (!auth.ok) return auth.response;

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = publishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const [totalRecords, availableCount, outOfStockCount] = await Promise.all([
      Medicine.countDocuments({ isActive: true, isPublished: true }),
      Medicine.countDocuments({
        isActive: true,
        isPublished: true,
        availability: "Available",
      }),
      Medicine.countDocuments({
        isActive: true,
        isPublished: true,
        availability: "Out of Stock",
      }),
    ]);

    if (totalRecords === 0) {
      return NextResponse.json(
        {
          error:
            "Cannot publish weekly stock update with 0 published medicines. Add or import verified medicines first.",
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const nextDueAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const summary =
      parsed.data.summary ||
      `Weekly inventory disclosure published (${availableCount} available, ${outOfStockCount} out of stock)`;

    const created = await StockUpdate.create({
      updateType: parsed.data.updateType,
      summary,
      totalRecords,
      availableCount,
      outOfStockCount,
      addedCount: 0,
      updatedCount: totalRecords,
      status: "PUBLISHED",
      publishedAt: now,
      nextDueAt,
      fileName: "",
      performedBy: auth.user.sub,
      performedByName: auth.user.name,
    });

    await logAuditEvent({
      actor: auth.user,
      action: "WEEKLY_STOCK_PUBLISHED",
      entityType: "StockUpdate",
      entityId: String(created._id),
      summary,
      request,
    });

    return NextResponse.json({
      ok: true,
      id: String(created._id),
      weeklyCompliance: calculateWeeklyStockStatus(now),
    });
  } catch (err) {
    console.error("POST /api/admin/stock-updates error:", err);
    return NextResponse.json(
      { error: "Failed to publish weekly stock update." },
      { status: 500 }
    );
  }
}
