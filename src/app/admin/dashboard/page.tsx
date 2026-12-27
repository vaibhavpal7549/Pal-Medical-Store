"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Pill,
  CheckCircle2,
  XCircle,
  CalendarClock,
  UserCheck,
  FileBadge2,
  AlertTriangle,
  ArrowRight,
  Activity,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import AdminShell from "@/components/admin/AdminShell";
import { COMPLIANCE_CLAIMS_TO_VERIFY } from "@/lib/constants";

interface DashboardData {
  stats: {
    totalMedicines: number;
    availableMedicines: number;
    outOfStockMedicines: number;
    publishedMedicines: number;
    activePharmacists: number;
    verifiedPharmacists: number;
    totalLicences: number;
    verifiedLicences: number;
    expiringLicences: number;
  };
  weeklyCompliance: {
    status: string;
    lastUpdatedAt: string | null;
    nextDueAt: string | null;
  };
  categoryBreakdown: {
    category: string;
    total: number;
    available: number;
    outOfStock: number;
  }[];
  updateHistoryChart: {
    date: string;
    total: number;
    available: number;
    outOfStock: number;
  }[];
  recentActivities: {
    id: string;
    actorName: string;
    actorRole: string;
    action: string;
    entityType: string;
    summary: string;
    createdAt: string;
  }[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/dashboard", { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Failed to load dashboard");
        return j as DashboardData;
      })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Load error"));
  }, []);

  return (
    <AdminShell
      title="Dashboard Overview"
      subtitle="Inventory metrics, compliance status, and recent administrative activity"
    >
      {error && (
        <div className="mb-6 rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Overdue / Setup Warning */}
          {(data.weeklyCompliance.status === "Overdue" ||
            data.weeklyCompliance.status === "Not Yet Configured" ||
            data.stats.expiringLicences > 0) && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-wrap items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-sm text-amber-950 space-y-1 flex-1 min-w-0">
                <div className="font-bold">Compliance Attention Required</div>
                {data.weeklyCompliance.status === "Overdue" && (
                  <p>
                    Weekly stock update is <strong>Overdue</strong>. Publish a
                    verified inventory update from{" "}
                    <Link href="/admin/stock-history" className="underline font-semibold">
                      Weekly Stock
                    </Link>
                    .
                  </p>
                )}
                {data.weeklyCompliance.status === "Not Yet Configured" && (
                  <p>
                    No weekly stock update has been published yet. Add verified
                    medicines and publish your first update.
                  </p>
                )}
                {data.stats.expiringLicences > 0 && (
                  <p>
                    {data.stats.expiringLicences} licence(s) expiring within 60
                    days or already expired. Review in{" "}
                    <Link href="/admin/licences" className="underline font-semibold">
                      Licences
                    </Link>
                    .
                  </p>
                )}
              </div>
            </div>
          )}

          {/* KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <KpiCard
              icon={Pill}
              label="Total Active Medicines"
              value={String(data.stats.totalMedicines)}
              sub={`${data.stats.publishedMedicines} published publicly`}
              tone="slate"
            />
            <KpiCard
              icon={CheckCircle2}
              label="Available Medicines"
              value={String(data.stats.availableMedicines)}
              sub="Marked Available"
              tone="emerald"
            />
            <KpiCard
              icon={XCircle}
              label="Out of Stock"
              value={String(data.stats.outOfStockMedicines)}
              sub="Needs restock verification"
              tone="rose"
            />
            <KpiCard
              icon={CalendarClock}
              label="Weekly Stock Status"
              value={data.weeklyCompliance.status}
              sub={
                data.weeklyCompliance.lastUpdatedAt
                  ? `Last: ${new Date(
                      data.weeklyCompliance.lastUpdatedAt
                    ).toLocaleDateString("en-IN")}`
                  : "No publication yet"
              }
              tone={
                data.weeklyCompliance.status === "Updated"
                  ? "emerald"
                  : data.weeklyCompliance.status === "Overdue"
                  ? "rose"
                  : "amber"
              }
            />
            <KpiCard
              icon={UserCheck}
              label="Pharmacist Status"
              value={`${data.stats.verifiedPharmacists} / ${data.stats.activePharmacists} Verified`}
              sub="Active verified profiles"
              tone={data.stats.verifiedPharmacists > 0 ? "emerald" : "amber"}
            />
            <KpiCard
              icon={FileBadge2}
              label="Drug Licences"
              value={`${data.stats.verifiedLicences} / ${data.stats.totalLicences} Verified`}
              sub={
                data.stats.expiringLicences > 0
                  ? `${data.stats.expiringLicences} expiring soon`
                  : "No upcoming expiries"
              }
              tone={data.stats.verifiedLicences > 0 ? "emerald" : "amber"}
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-900 text-sm sm:text-base">
                  Inventory by Category
                </h2>
                <Link
                  href="/admin/medicines"
                  className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
                >
                  Manage <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {data.categoryBreakdown.length === 0 ? (
                <p className="text-sm text-slate-500 py-14 text-center">
                  Add medicines to view category distribution.
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.categoryBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="category"
                        tick={{ fontSize: 11 }}
                        interval={0}
                        angle={-20}
                        textAnchor="end"
                        height={55}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="available" name="Available" fill="#16a34a" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="outOfStock" name="Out of Stock" fill="#e11d48" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-900 text-sm sm:text-base">
                  Published Stock Update History
                </h2>
                <Link
                  href="/admin/stock-history"
                  className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
                >
                  View History <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {data.updateHistoryChart.length === 0 ? (
                <p className="text-sm text-slate-500 py-14 text-center">
                  Publish your first weekly update to track history.
                </p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.updateHistoryChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="available"
                        name="Available"
                        stroke="#16a34a"
                        strokeWidth={2}
                      />
                      <Line
                        type="monotone"
                        dataKey="outOfStock"
                        name="Out of Stock"
                        stroke="#e11d48"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Recent Activity + Claims Review */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
                  <Activity className="w-4 h-4 text-emerald-600" />
                  Recent Activity
                </h2>
              </div>
              {data.recentActivities.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  No activity recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-[42rem] overflow-y-auto pr-2">
                  {data.recentActivities.map((act) => (
                    <div key={act.id} className="py-3 text-sm">
                      <div className="font-semibold text-slate-900">
                        {act.summary}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {act.actorName} ({act.actorRole || "System"}) ·{" "}
                        {act.createdAt
                          ? new Date(act.createdAt).toLocaleString("en-IN")
                          : ""}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Existing Website Claims Pending Owner Verification
                </h2>
              </div>
              <div className="divide-y divide-slate-100 max-h-[42rem] overflow-y-auto pr-2">
                {COMPLIANCE_CLAIMS_TO_VERIFY.map((item) => (
                  <div key={item.claim} className="py-3 text-sm space-y-0.5">
                    <div className="font-semibold text-slate-900">
                      {item.claim}
                    </div>
                    <div className="text-xs font-medium text-amber-700">
                      Where: {item.location}
                    </div>
                    <div className="text-xs text-slate-500 leading-relaxed">
                      {item.note}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: typeof Pill;
  label: string;
  value: string;
  sub: string;
  tone: "slate" | "emerald" | "rose" | "amber";
}) {
  const styles = {
    slate: "bg-slate-100 text-slate-700",
    emerald: "bg-emerald-50 text-emerald-700",
    rose: "bg-rose-50 text-rose-700",
    amber: "bg-amber-50 text-amber-700",
  }[tone];

  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex items-start gap-4">
      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${styles}`}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </div>
        <div className="text-xl font-extrabold text-slate-900 mt-0.5 truncate">
          {value}
        </div>
        <div className="text-xs text-slate-500 mt-0.5 truncate">{sub}</div>
      </div>
    </div>
  );
}
