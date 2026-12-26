import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Medicine, StockUpdate } from "@/lib/models";
import { medicineSchema } from "@/lib/validators";
import { MAX_UPLOAD_ROWS } from "@/lib/constants";
import { logAuditEvent } from "@/lib/audit";

const bulkImportSchema = z.object({
  fileName: z.string().trim().max(240).optional().default("bulk-upload.xlsx"),
  publishImmediately: z.boolean().optional().default(true),
  rows: z.array(medicineSchema).min(1, "No rows provided").max(MAX_UPLOAD_ROWS),
});

export async function POST(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "INVENTORY_MANAGER"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = bulkImportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Import validation failed. Nothing was published.",
        details: parsed.error.issues.slice(0, 20).map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const { rows, fileName, publishImmediately } = parsed.data;
  const now = new Date();
  let addedCount = 0;
  let updatedCount = 0;

  try {
    await connectToDatabase();

    // Verify no duplicate medicineName + strength + brandName inside the payload itself
    const seen = new Set<string>();
    const dupes: string[] = [];
    for (const r of rows) {
      const key = `${r.medicineName.toLowerCase()}|${(r.brandName || "").toLowerCase()}|${(r.strength || "").toLowerCase()}`;
      if (seen.has(key)) {
        dupes.push(r.medicineName);
      }
      seen.add(key);
    }
    if (dupes.length > 0) {
      return NextResponse.json(
        {
          error: `Duplicate rows detected in import (${dupes.slice(0, 5).join(", ")}). Resolve duplicates before confirming import.`,
        },
        { status: 400 }
      );
    }

    for (const row of rows) {
      const existing = await Medicine.findOne({
        medicineName: new RegExp(`^${row.medicineName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
        strength: row.strength || "",
        brandName: row.brandName || "",
      });

      if (existing) {
        existing.genericName = row.genericName || existing.genericName;
        existing.manufacturer = row.manufacturer || existing.manufacturer;
        existing.category = row.category || existing.category;
        existing.composition = row.composition || existing.composition;
        existing.dosageForm = row.dosageForm || existing.dosageForm;
        existing.mrp = row.mrp ?? existing.mrp;
        existing.mrpVerified = row.mrpVerified ?? existing.mrpVerified;
        existing.availability = row.availability;
        existing.isPublished = publishImmediately ? row.isPublished : false;
        existing.isActive = true;
        existing.notes = row.notes || existing.notes;
        existing.lastUpdatedAt = now;
        existing.updatedBy = auth.user.sub as unknown as typeof existing.updatedBy;
        await existing.save();
        updatedCount += 1;
      } else {
        await Medicine.create({
          ...row,
          isPublished: publishImmediately ? row.isPublished : false,
          isActive: true,
          lastUpdatedAt: now,
          updatedBy: auth.user.sub,
        });
        addedCount += 1;
      }
    }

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

    const nextDueAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const stockUpdate = await StockUpdate.create({
      updateType: "BULK_IMPORT",
      summary: `Bulk import from ${fileName}: ${addedCount} added, ${updatedCount} updated`,
      totalRecords,
      availableCount,
      outOfStockCount,
      addedCount,
      updatedCount,
      status: publishImmediately ? "PUBLISHED" : "DRAFT",
      publishedAt: publishImmediately ? now : null,
      nextDueAt: publishImmediately ? nextDueAt : null,
      fileName,
      performedBy: auth.user.sub,
      performedByName: auth.user.name,
    });

    await logAuditEvent({
      actor: auth.user,
      action: publishImmediately ? "BULK_IMPORT_PUBLISHED" : "BULK_IMPORT_DRAFT",
      entityType: "StockUpdate",
      entityId: String(stockUpdate._id),
      summary: stockUpdate.summary,
      request,
      metadata: { addedCount, updatedCount, totalRows: rows.length, fileName },
    });

    return NextResponse.json({
      ok: true,
      addedCount,
      updatedCount,
      totalRecords,
      stockUpdateId: String(stockUpdate._id),
      status: stockUpdate.status,
    });
  } catch (err) {
    console.error("POST /api/admin/medicines/bulk error:", err);
    return NextResponse.json(
      { error: "Bulk import failed. Please inspect logs and retry." },
      { status: 500 }
    );
  }
}
