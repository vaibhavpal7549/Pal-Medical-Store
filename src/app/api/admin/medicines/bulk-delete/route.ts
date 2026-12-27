import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Medicine } from "@/lib/models";
import { logAuditEvent } from "@/lib/audit";

const bulkDeleteSchema = z.object({
  ids: z
    .array(z.string().trim().min(1))
    .min(1, "Select at least one medicine.")
    .max(200, "Maximum 200 medicines can be deleted at once."),
  hard: z.boolean().optional().default(false),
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

  const parsed = bulkDeleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request." },
      { status: 400 }
    );
  }

  const { ids, hard } = parsed.data;
  const uniqueValidIds = Array.from(
    new Set(ids.filter((id) => mongoose.Types.ObjectId.isValid(id)))
  );

  if (uniqueValidIds.length === 0) {
    return NextResponse.json(
      { error: "No valid medicine IDs provided." },
      { status: 400 }
    );
  }

  if (hard && auth.user.role !== "SUPERADMIN") {
    return NextResponse.json(
      { error: "Only SUPERADMIN can permanently delete medicines." },
      { status: 403 }
    );
  }

  try {
    await connectToDatabase();

    if (hard) {
      const result = await Medicine.deleteMany({
        _id: { $in: uniqueValidIds },
      });

      await logAuditEvent({
        actor: auth.user,
        action: "MEDICINE_BULK_DELETED",
        entityType: "Medicine",
        summary: `Permanently deleted ${result.deletedCount} medicine(s)`,
        request,
        metadata: { count: result.deletedCount },
      });

      return NextResponse.json({
        ok: true,
        affectedCount: result.deletedCount,
        mode: "deleted",
      });
    }

    const result = await Medicine.updateMany(
      { _id: { $in: uniqueValidIds } },
      {
        $set: {
          isActive: false,
          isPublished: false,
          updatedBy: auth.user.sub,
          lastUpdatedAt: new Date(),
        },
      }
    );

    await logAuditEvent({
      actor: auth.user,
      action: "MEDICINE_BULK_DEACTIVATED",
      entityType: "Medicine",
      summary: `Removed/deactivated ${result.modifiedCount} medicine(s) from active inventory`,
      request,
      metadata: { count: result.modifiedCount },
    });

    return NextResponse.json({
      ok: true,
      affectedCount: result.modifiedCount,
      mode: "deactivated",
    });
  } catch (err) {
    console.error("POST /api/admin/medicines/bulk-delete error:", err);
    return NextResponse.json(
      { error: "Bulk delete failed. Please try again." },
      { status: 500 }
    );
  }
}
