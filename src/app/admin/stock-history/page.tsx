"use client";

import { useEffect, useState, useCallback, type FormEvent } from "react";
import { CalendarClock, CheckCircle2, AlertTriangle, Send } from "lucide-react";
import AdminShell from "@/components/admin/AdminShell";

interface StockUpdateRecord {
  id: string;
  updateType: string;
  summary: string;
  totalRecords: number;
  availableCount: number;
  outOfStockCount: number;
  addedCount: number;
  updatedCount: number;
  status: string;
  fileName: string;
  performedByName: string;
  publishedAt: string | null;
  nextDueAt: string | null;
}

export default function AdminStockHistoryPage() {
  const [weekly, setWeekly] = useState<{
    status: string;
    lastUpdatedAt: string | null;
    nextDueAt: string | null;
  } | null>(null);
  const [items, setItems] = useState<StockUpdateRecord[]>([]);
  const [summary, setSummary] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadData = useCallback(async () => {
    const res = await fetch("/api/admin/stock-updates", { cache: "no-store" });
    const json = await res.json();
    if (res.ok) {
      setWeekly(json.weeklyCompliance);
      setItems(json.items || []);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/stock-updates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updateType: "WEEKLY_PUBLISH",
          summary: summary.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Publish failed");
      setSummary("");
      setMsg({ type: "ok", text: "Weekly stock compliance update published." });
      loadData();
    } catch (e) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "Publish failed" });
    } finally {
      setPublishing(false);
    }
  };

  const badgeTone =
    weekly?.status === "Updated"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : weekly?.status === "Overdue"
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : "bg-amber-50 text-amber-800 border-amber-200";

  return (
    <AdminShell
      title="Weekly Stock Compliance"
      subtitle="Track weekly disclosure status, publish verified updates, and view full history"
      allowedRoles={["SUPERADMIN", "INVENTORY_MANAGER"]}
    >
      <div className="space-y-6">
        {msg && (
          <div
            className={`rounded-xl px-4 py-3 text-sm border ${
              msg.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {msg.text}
          </div>
        )}

        {/* Status Card */}
        <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <CalendarClock className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Current Weekly Status
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${badgeTone}`}>
                  {weekly?.status === "Updated" ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  {weekly?.status || "Loading..."}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-1.5">
                Last published:{" "}
                <strong>
                  {weekly?.lastUpdatedAt
                    ? new Date(weekly.lastUpdatedAt).toLocaleString("en-IN")
                    : "None"}
                </strong>{" "}
                · Next due:{" "}
                <strong>
                  {weekly?.nextDueAt
                    ? new Date(weekly.nextDueAt).toLocaleDateString("en-IN")
                    : "Pending first publication"}
                </strong>
              </div>
            </div>
          </div>

          <form onSubmit={handlePublish} className="flex flex-wrap items-center gap-2 flex-1 max-w-lg">
            <input
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Optional update note (e.g., Verified Friday stock)"
              className="flex-1 min-w-[200px] px-3 py-2 text-sm rounded-xl border border-slate-300"
            />
            <button
              type="submit"
              disabled={publishing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {publishing ? "Publishing..." : "Publish Weekly Update"}
            </button>
          </form>
        </div>

        {/* History Table */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[700px]">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Summary</th>
                  <th className="px-4 py-3">Counts (Avail / OOS)</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Published By</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      No stock update history yet.
                    </td>
                  </tr>
                ) : (
                  items.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 text-xs font-bold text-slate-700">
                        {u.updateType}
                      </td>
                      <td className="px-4 py-3 text-slate-800">
                        <div>{u.summary}</div>
                        {u.fileName && (
                          <div className="text-[11px] text-slate-400">
                            File: {u.fileName}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        <span className="text-emerald-700 font-bold">
                          {u.availableCount}
                        </span>{" "}
                        /{" "}
                        <span className="text-rose-700 font-bold">
                          {u.outOfStockCount}
                        </span>{" "}
                        <span className="text-slate-400">({u.totalRecords} total)</span>
                      </td>
                      <td className="px-4 py-3 text-xs font-bold">{u.status}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {u.performedByName}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {u.publishedAt
                          ? new Date(u.publishedAt).toLocaleString("en-IN")
                          : "Draft"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
