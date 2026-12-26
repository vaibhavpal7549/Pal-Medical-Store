import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { AuditLog } from "@/lib/models";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "30", 10) || 30));
  const action = (searchParams.get("action") || "").trim();

  try {
    await connectToDatabase();
    const filter: Record<string, unknown> = {};
    if (action) filter.action = action;

    const [items, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return NextResponse.json({
      items: items.map((a) => ({
        id: String(a._id),
        actorName: a.actorName,
        actorEmail: a.actorEmail,
        actorRole: a.actorRole,
        action: a.action,
        entityType: a.entityType,
        entityId: a.entityId,
        summary: a.summary,
        ipAddress: a.ipAddress,
        createdAt: a.createdAt ? new Date(a.createdAt).toISOString() : "",
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error("GET /api/admin/audit-logs error:", err);
    return NextResponse.json({ error: "Failed to load audit logs." }, { status: 500 });
  }
}
