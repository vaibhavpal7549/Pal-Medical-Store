import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { PageVisit } from "@/lib/models";

function getIstKeys(date = new Date()): { dateKey: string; monthKey: string } {
  const dateKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  return {
    dateKey,
    monthKey: dateKey.slice(0, 7),
  };
}

function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatReadableMonth(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  if (!y || !m) return monthKey;
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export async function GET(request: Request) {
  const auth = await requireApiAuth(request, ["SUPERADMIN"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const { dateKey: todayKey, monthKey: currentMonth } = getIstKeys();
  const requestedMonth = (searchParams.get("month") || "").trim();
  const selectedMonth = /^\d{4}-\d{2}$/.test(requestedMonth)
    ? requestedMonth
    : currentMonth;

  const activeThreshold = new Date(Date.now() - 5 * 60 * 1000); // Active within last 5 minutes

  try {
    await connectToDatabase();

    const [
      totalsAgg,
      activeVisitors,
      todayAgg,
      highestDayAgg,
      dailyAgg,
      monthlyAgg,
      availableMonthsRaw,
      topPagesAgg,
    ] = await Promise.all([
      PageVisit.aggregate([
        {
          $group: {
            _id: null,
            totalVisits: { $sum: "$visitCount" },
            uniqueVisitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            _id: 0,
            totalVisits: 1,
            uniqueVisitors: { $size: "$uniqueVisitors" },
          },
        },
      ]),
      PageVisit.distinct("visitorId", { lastSeenAt: { $gte: activeThreshold } }),
      PageVisit.aggregate([
        { $match: { dateKey: todayKey } },
        {
          $group: {
            _id: null,
            visits: { $sum: "$visitCount" },
            uniqueVisitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            _id: 0,
            visits: 1,
            uniqueVisitors: { $size: "$uniqueVisitors" },
          },
        },
      ]),
      PageVisit.aggregate([
        {
          $group: {
            _id: "$dateKey",
            visits: { $sum: "$visitCount" },
            uniqueVisitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            _id: 0,
            dateKey: "$_id",
            visits: 1,
            uniqueVisitors: { $size: "$uniqueVisitors" },
          },
        },
        { $sort: { visits: -1, uniqueVisitors: -1, dateKey: -1 } },
        { $limit: 1 },
      ]),
      PageVisit.aggregate([
        { $match: { monthKey: selectedMonth } },
        {
          $group: {
            _id: "$dateKey",
            visits: { $sum: "$visitCount" },
            uniqueVisitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            _id: 0,
            dateKey: "$_id",
            visits: 1,
            uniqueVisitors: { $size: "$uniqueVisitors" },
          },
        },
        { $sort: { dateKey: 1 } },
      ]),
      PageVisit.aggregate([
        {
          $group: {
            _id: "$monthKey",
            visits: { $sum: "$visitCount" },
            uniqueVisitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            _id: 0,
            monthKey: "$_id",
            visits: 1,
            uniqueVisitors: { $size: "$uniqueVisitors" },
          },
        },
        { $sort: { monthKey: 1 } },
        { $limit: 12 },
      ]),
      PageVisit.distinct("monthKey"),
      PageVisit.aggregate([
        {
          $group: {
            _id: "$path",
            visits: { $sum: "$visitCount" },
            uniqueVisitors: { $addToSet: "$visitorId" },
          },
        },
        {
          $project: {
            _id: 0,
            path: "$_id",
            visits: 1,
            uniqueVisitors: { $size: "$uniqueVisitors" },
          },
        },
        { $sort: { visits: -1 } },
        { $limit: 10 },
      ]),
    ]);

    const availableMonths = Array.from(
      new Set([...(availableMonthsRaw as string[]), currentMonth, selectedMonth])
    )
      .filter((m) => /^\d{4}-\d{2}$/.test(m))
      .sort()
      .reverse();

    const highest = highestDayAgg[0] || null;

    return NextResponse.json({
      todayKey,
      todayLabel: formatReadableDate(todayKey),
      selectedMonth,
      selectedMonthLabel: formatReadableMonth(selectedMonth),
      availableMonths: availableMonths.map((m) => ({
        key: m,
        label: formatReadableMonth(m),
      })),
      summary: {
        totalVisitsTillNow: Number(totalsAgg[0]?.totalVisits || 0),
        uniqueVisitorsTillNow: Number(totalsAgg[0]?.uniqueVisitors || 0),
        activeNow: activeVisitors.length,
        todayVisits: Number(todayAgg[0]?.visits || 0),
        todayUniqueVisitors: Number(todayAgg[0]?.uniqueVisitors || 0),
        highestDay: highest
          ? {
              dateKey: String(highest.dateKey),
              formattedDate: formatReadableDate(String(highest.dateKey)),
              visits: Number(highest.visits || 0),
              uniqueVisitors: Number(highest.uniqueVisitors || 0),
            }
          : null,
      },
      dailySeries: dailyAgg.map((d) => ({
        dateKey: String(d.dateKey),
        label: String(d.dateKey).slice(8, 10) + " " + formatReadableDate(String(d.dateKey)).split(" ")[1],
        fullDate: formatReadableDate(String(d.dateKey)),
        visits: Number(d.visits || 0),
        uniqueVisitors: Number(d.uniqueVisitors || 0),
      })),
      monthlySeries: monthlyAgg.map((m) => ({
        monthKey: String(m.monthKey),
        label: formatReadableMonth(String(m.monthKey)),
        visits: Number(m.visits || 0),
        uniqueVisitors: Number(m.uniqueVisitors || 0),
      })),
      topPages: topPagesAgg.map((p) => ({
        path: String(p.path || "/"),
        visits: Number(p.visits || 0),
        uniqueVisitors: Number(p.uniqueVisitors || 0),
      })),
    });
  } catch (err) {
    console.error("GET /api/admin/analytics error:", err);
    return NextResponse.json(
      { error: "Failed to load website analytics." },
      { status: 500 }
    );
  }
}
