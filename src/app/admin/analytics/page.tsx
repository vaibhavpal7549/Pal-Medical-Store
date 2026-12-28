"use client";

import { useEffect, useState, useCallback } from "react";
import {
  BarChart3,
  Eye,
  Users,
  Trophy,
  CalendarDays,
  RefreshCw,
  Globe,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import AdminShell from "@/components/admin/AdminShell";

interface AnalyticsResponse {
  todayKey: string;
  todayLabel: string;
  selectedMonth: string;
  selectedMonthLabel: string;
  availableMonths: { key: string; label: string }[];
  summary: {
    totalVisitsTillNow: number;
    uniqueVisitorsTillNow: number;
    activeNow: number;
    todayVisits: number;
    todayUniqueVisitors: number;
    highestDay: {
      dateKey: string;
      formattedDate: string;
      visits: number;
      uniqueVisitors: number;
    } | null;
  };
  dailySeries: {
    dateKey: string;
    label: string;
    fullDate: string;
    visits: number;
    uniqueVisitors: number;
  }[];
  monthlySeries: {
    monthKey: string;
    label: string;
    visits: number;
    uniqueVisitors: number;
  }[];
  topPages: {
    path: string;
    visits: number;
    uniqueVisitors: number;
  }[];
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [viewMode, setViewMode] = useState<"daily" | "monthly">("daily");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchAnalytics = useCallback(
    async (monthOverride?: string, isManual = false) => {
      if (isManual) setRefreshing(true);
      setError("");
      try {
        const params = new URLSearchParams();
        const m = monthOverride ?? selectedMonth;
        if (m) params.set("month", m);
        const query = params.toString();
        const res = await fetch(
          `/api/admin/analytics${query ? `?${query}` : ""}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load analytics");
        setData(json as AnalyticsResponse);
        if (!selectedMonth && json.selectedMonth) {
          setSelectedMonth(String(json.selectedMonth));
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load analytics");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedMonth]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchAnalytics();
    }, 0);
    const interval = window.setInterval(() => {
      void fetchAnalytics();
    }, 30 * 1000); // Auto-refresh active visitors every 30s
    return () => {
      clearTimeout(t);
      window.clearInterval(interval);
    };
  }, [fetchAnalytics]);

  const chartData: {
    key: string;
    label: string;
    displayDate: string;
    visits: number;
    uniqueVisitors: number;
  }[] =
    viewMode === "daily"
      ? (data?.dailySeries || []).map((d) => ({
          key: d.dateKey,
          label: d.label,
          displayDate: d.fullDate,
          visits: d.visits,
          uniqueVisitors: d.uniqueVisitors,
        }))
      : (data?.monthlySeries || []).map((m) => ({
          key: m.monthKey,
          label: m.label,
          displayDate: m.label,
          visits: m.visits,
          uniqueVisitors: m.uniqueVisitors,
        }));

  return (
    <AdminShell
      title="Website Analytics"
      subtitle="Real-time visitor counts, daily & monthly bar graphs, and peak traffic day"
      allowedRoles={["SUPERADMIN"]}
    >
      <div className="space-y-6">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Live tracking active (IST) · Auto-refreshes every 30s
          </div>

          <button
            type="button"
            onClick={() => void fetchAnalytics(selectedMonth, true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {loading && !data ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : data ? (
          <>
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Eye className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Total Visits Till Now
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
                    {data.summary.totalVisitsTillNow.toLocaleString("en-IN")}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {data.summary.uniqueVisitorsTillNow.toLocaleString("en-IN")} unique
                    visitors
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-emerald-200 p-5 shadow-xs flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 relative">
                  <Users className="w-5 h-5" />
                  <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white animate-pulse" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    Visitors Active Now
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
                    {data.summary.activeNow}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Active in last 5 minutes
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-amber-200 p-5 shadow-xs flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Highest Visitors Day
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
                    {data.summary.highestDay
                      ? `${data.summary.highestDay.visits.toLocaleString("en-IN")} visits`
                      : "—"}
                  </div>
                  <div className="text-xs font-semibold text-amber-700 mt-0.5 truncate">
                    {data.summary.highestDay
                      ? `${data.summary.highestDay.formattedDate} (${data.summary.highestDay.uniqueVisitors} unique)`
                      : "No visits recorded yet"}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Today&apos;s Visits
                  </div>
                  <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
                    {data.summary.todayVisits.toLocaleString("en-IN")}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {data.todayLabel} ({data.summary.todayUniqueVisitors} unique)
                  </div>
                </div>
              </div>
            </div>

            {/* Bar Graph Section */}
            <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-emerald-600" />
                    {viewMode === "daily"
                      ? `Daily Visitors — ${data.selectedMonthLabel}`
                      : "Monthly Visitors Overview"}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Real visits recorded from public pages (admin pages are excluded)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode("daily")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        viewMode === "daily"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Daily
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("monthly")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        viewMode === "monthly"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Monthly
                    </button>
                  </div>

                  {viewMode === "daily" && (
                    <select
                      value={selectedMonth || data.selectedMonth}
                      onChange={(e) => {
                        const nextMonth = e.target.value;
                        setSelectedMonth(nextMonth);
                        void fetchAnalytics(nextMonth, true);
                      }}
                      aria-label="Select month"
                      className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    >
                      {data.availableMonths.map((m) => (
                        <option key={m.key} value={m.key}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {chartData.length === 0 ? (
                <div className="py-16 text-center text-sm text-slate-500">
                  No visitor data recorded yet for this period. Visit your public
                  website pages to start seeing real analytics!
                </div>
              ) : (
                <div className="h-72 sm:h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar
                        dataKey="visits"
                        name="Total Visits"
                        fill="#16a34a"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="uniqueVisitors"
                        name="Unique Visitors"
                        fill="#2563eb"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Bottom Grid: Daily Breakdown Table + Top Pages */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
                <h2 className="font-bold text-slate-900 text-sm sm:text-base">
                  {viewMode === "daily"
                    ? `Date-wise Breakdown (${data.selectedMonthLabel})`
                    : "Month-wise Breakdown"}
                </h2>
                {chartData.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    No records yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto max-h-80 overflow-y-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 pr-4">
                            {viewMode === "daily" ? "Date" : "Month"}
                          </th>
                          <th className="py-2.5 pr-4 text-right">Total Visits</th>
                          <th className="py-2.5 text-right">Unique</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {[...chartData].reverse().map((row) => {
                          const isPeak =
                            viewMode === "daily" &&
                            data.summary.highestDay?.dateKey === row.key;
                          return (
                            <tr
                              key={row.key}
                              className={isPeak ? "bg-amber-50/60" : ""}
                            >
                              <td className="py-2.5 pr-4 font-semibold text-slate-800 whitespace-nowrap">
                                {row.displayDate}
                                {isPeak && (
                                  <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                                    Peak
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 pr-4 text-right font-bold text-emerald-700">
                                {row.visits.toLocaleString("en-IN")}
                              </td>
                              <td className="py-2.5 text-right text-slate-600">
                                {row.uniqueVisitors.toLocaleString("en-IN")}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
                <h2 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-600" />
                  Most Visited Pages
                </h2>
                {data.topPages.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    No page views recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.topPages.map((p) => {
                      const maxVisits = data.topPages[0]?.visits || 1;
                      const pct = Math.max(4, Math.round((p.visits / maxVisits) * 100));
                      return (
                        <div key={p.path} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-800 truncate">
                              {p.path === "/" ? "/ (Home Page)" : p.path}
                            </span>
                            <span className="shrink-0 text-slate-600 font-semibold">
                              {p.visits} visits · {p.uniqueVisitors} unique
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </AdminShell>
  );
}
