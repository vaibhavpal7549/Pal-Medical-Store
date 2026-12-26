import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { StoreSettings } from "@/lib/models";
import { STORE_DEFAULTS } from "@/lib/constants";
import { storeSettingsSchema } from "@/lib/validators";
import { logAuditEvent } from "@/lib/audit";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "CONTENT_MANAGER"]);
  if (!auth.ok) return auth.response;

  try {
    await connectToDatabase();
    const doc = await StoreSettings.findOne().sort({ updatedAt: -1 }).lean();
    if (!doc) {
      return NextResponse.json({
        configured: false,
        settings: {
          storeName: STORE_DEFAULTS.storeName,
          tagline: STORE_DEFAULTS.tagline,
          address: STORE_DEFAULTS.address,
          phone: STORE_DEFAULTS.phone,
          email: STORE_DEFAULTS.email,
          openingHours: STORE_DEFAULTS.openingHours,
          websiteUrl: STORE_DEFAULTS.websiteUrl,
          licenceHolderName: "",
          whatsappEnabled: true,
          homeDeliveryNote: "",
          availabilityNotice: STORE_DEFAULTS.availabilityNotice,
          complianceNotes: "",
        },
      });
    }

    return NextResponse.json({
      configured: true,
      settings: {
        storeName: doc.storeName,
        tagline: doc.tagline || STORE_DEFAULTS.tagline,
        address: doc.address,
        phone: doc.phone,
        email: doc.email,
        openingHours: doc.openingHours,
        websiteUrl: doc.websiteUrl,
        licenceHolderName: doc.licenceHolderName || "",
        whatsappEnabled: Boolean(doc.whatsappEnabled),
        homeDeliveryNote: doc.homeDeliveryNote || "",
        availabilityNotice: doc.availabilityNotice || STORE_DEFAULTS.availabilityNotice,
        complianceNotes: doc.complianceNotes || "",
      },
    });
  } catch (err) {
    console.error("GET /api/admin/store-settings error:", err);
    return NextResponse.json({ error: "Failed to load store settings." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN", "CONTENT_MANAGER"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = storeSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid store settings." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const existing = await StoreSettings.findOne();
    if (existing) {
      Object.assign(existing, parsed.data, { updatedBy: auth.user.sub });
      await existing.save();
    } else {
      await StoreSettings.create({ ...parsed.data, updatedBy: auth.user.sub });
    }

    await logAuditEvent({
      actor: auth.user,
      action: "STORE_SETTINGS_UPDATED",
      entityType: "StoreSettings",
      summary: `Updated store settings for "${parsed.data.storeName}"`,
      request,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PUT /api/admin/store-settings error:", err);
    return NextResponse.json({ error: "Failed to update store settings." }, { status: 500 });
  }
}
