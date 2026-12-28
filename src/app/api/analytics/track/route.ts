import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase, isDatabaseConfigured } from "@/lib/db";
import { PageVisit } from "@/lib/models";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const trackSchema = z.object({
  visitorId: z
    .string()
    .trim()
    .min(8)
    .max(100)
    .regex(/^[A-Za-z0-9_-]+$/),
  path: z.string().trim().min(1).max(200).default("/"),
  isHeartbeat: z.boolean().optional().default(false),
});

function getIstKeys(date = new Date()): { dateKey: string; monthKey: string } {
  const dateKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date); // YYYY-MM-DD
  return {
    dateKey,
    monthKey: dateKey.slice(0, 7), // YYYY-MM
  };
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, tracked: false });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit(`track:${ip}`, 120, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ ok: true, tracked: false }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid tracking payload." }, { status: 400 });
  }

  // Normalize path and never track admin or API routes
  const rawPath = parsed.data.path.split("?")[0].split("#")[0] || "/";
  const safePath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  if (safePath.startsWith("/admin") || safePath.startsWith("/api")) {
    return NextResponse.json({ ok: true, tracked: false });
  }

  try {
    await connectToDatabase();
    const now = new Date();
    const { dateKey, monthKey } = getIstKeys(now);

    if (parsed.data.isHeartbeat) {
      await PageVisit.updateOne(
        { visitorId: parsed.data.visitorId, dateKey, path: safePath },
        { $set: { lastSeenAt: now } }
      );
    } else {
      await PageVisit.findOneAndUpdate(
        { visitorId: parsed.data.visitorId, dateKey, path: safePath },
        {
          $inc: { visitCount: 1 },
          $set: { lastSeenAt: now, monthKey },
        },
        { upsert: true }
      );
    }

    return NextResponse.json({ ok: true, tracked: true });
  } catch (err) {
    console.error("Analytics track error:", err);
    // Never break public visitor UX if analytics write fails
    return NextResponse.json({ ok: true, tracked: false });
  }
}
