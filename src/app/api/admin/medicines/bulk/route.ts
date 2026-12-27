import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Medicine, StockUpdate } from "@/lib/models";
import { MAX_UPLOAD_ROWS } from "@/lib/constants";
import { logAuditEvent } from "@/lib/audit";

const NIL_VALUES = new Set(["", "nil", "nill", "null", "n/a", "na", "-", "--", "none"]);

function isNilLike(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") {
    return NIL_VALUES.has(value.trim().toLowerCase());
  }
  return false;
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Match string case-insensitively allowing flexible internal whitespace. */
function buildFlexibleExactRegex(value: string): RegExp {
  const parts = normalizeText(value).split(" ").map(escapeRegex);
  return new RegExp(`^\\s*${parts.join("\\s+")}\\s*$`, "i");
}

/**
 * Dedicated bulk row schema WITHOUT destructive defaults,
 * so blank/NIL Excel cells remain undefined and never overwrite existing DB values.
 */
const bulkRowSchema = z.object({
  medicineName: z.string().trim().min(1, "Medicine name is required").max(200),
  brandName: z.string().trim().max(200).optional(),
  genericName: z.string().trim().max(240).optional(),
  manufacturer: z.string().trim().max(200).optional(),
  category: z.string().trim().max(120).optional(),
  composition: z.string().trim().max(400).optional(),
  strength: z.string().trim().max(100).optional(),
  dosageForm: z.string().trim().max(80).optional(),
  mrp: z.union([z.number().min(0).max(1000000), z.null()]).optional(),
  mrpVerified: z.boolean().optional(),
  availability: z.enum(["Available", "Out of Stock"]).optional(),
  isPublished: z.boolean().optional(),
  notes: z.string().trim().max(500).optional(),
});

const bulkImportSchema = z.object({
  fileName: z.string().trim().max(240).optional().default("bulk-upload.xlsx"),
  publishImmediately: z.boolean().optional().default(true),
  rows: z.array(bulkRowSchema).min(1, "No rows provided").max(MAX_UPLOAD_ROWS),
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

    // Prevent duplicates inside the same uploaded spreadsheet itself
    const seen = new Set<string>();
    const dupes: string[] = [];
    for (const r of rows) {
      const key = normalizeText(r.medicineName).toLowerCase();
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
      const cleanName = normalizeText(row.medicineName);
      const cleanBrand = !isNilLike(row.brandName) ? normalizeText(row.brandName!) : "";
      const cleanGeneric = !isNilLike(row.genericName) ? normalizeText(row.genericName!) : "";
      const cleanMfg = !isNilLike(row.manufacturer) ? normalizeText(row.manufacturer!) : "";
      const cleanCategory = !isNilLike(row.category) ? normalizeText(row.category!) : "";
      const cleanComposition = !isNilLike(row.composition)
        ? normalizeText(row.composition!)
        : "";
      const cleanStrength = !isNilLike(row.strength) ? normalizeText(row.strength!) : "";
      const cleanDosage = !isNilLike(row.dosageForm) ? normalizeText(row.dosageForm!) : "";
      const cleanNotes = !isNilLike(row.notes) ? normalizeText(row.notes!) : "";

      const orConditions: Record<string, unknown>[] = [
        { medicineName: buildFlexibleExactRegex(cleanName) },
      ];
      if (cleanBrand && cleanStrength) {
        orConditions.push({
          brandName: buildFlexibleExactRegex(cleanBrand),
          strength: buildFlexibleExactRegex(cleanStrength),
        });
      }

      const existing = await Medicine.findOne({ $or: orConditions });

      if (existing) {
        // Merge safely: ONLY overwrite fields that are explicitly non-nil in the new Excel file
        existing.medicineName = cleanName;
        if (cleanBrand) existing.brandName = cleanBrand;
        if (cleanGeneric) existing.genericName = cleanGeneric;
        if (cleanMfg) existing.manufacturer = cleanMfg;
        if (cleanCategory) existing.category = cleanCategory;
        if (cleanComposition) existing.composition = cleanComposition;
        if (cleanStrength) existing.strength = cleanStrength;
        if (cleanDosage) existing.dosageForm = cleanDosage;
        if (cleanNotes) existing.notes = cleanNotes;

        if (row.mrp !== undefined && row.mrp !== null) {
          existing.mrp = row.mrp;
          if (row.mrpVerified !== undefined) {
            existing.mrpVerified = row.mrpVerified;
          }
        } else if (row.mrpVerified !== undefined && existing.mrp !== null) {
          existing.mrpVerified = row.mrpVerified;
        }

        if (row.availability !== undefined) {
          existing.availability = row.availability;
        }
        if (row.isPublished !== undefined) {
          existing.isPublished = publishImmediately ? row.isPublished : false;
        }

        existing.isActive = true;
        existing.lastUpdatedAt = now;
        existing.updatedBy = auth.user.sub as unknown as typeof existing.updatedBy;
        await existing.save();
        updatedCount += 1;
      } else {
        await Medicine.create({
          medicineName: cleanName,
          brandName: cleanBrand,
          genericName: cleanGeneric,
          manufacturer: cleanMfg,
          category: cleanCategory || "Other",
          composition: cleanComposition,
          strength: cleanStrength,
          dosageForm: cleanDosage || "Tablet",
          mrp: row.mrp !== undefined ? row.mrp : null,
          mrpVerified: row.mrpVerified ?? false,
          availability: row.availability || "Available",
          isPublished: publishImmediately ? (row.isPublished ?? true) : false,
          isActive: true,
          notes: cleanNotes,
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
      summary: `Bulk import from ${fileName}: ${addedCount} added, ${updatedCount} updated (no duplicates)`,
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
